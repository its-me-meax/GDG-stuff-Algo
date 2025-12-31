import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import Leaderboard from '../components/app/Leaderboard';
import MatchVisualizer from '../components/app/MatchVisualizer';
import useWebSocket from "@/hooks/useWebSocket";
import TeamVisualboard from '@/components/app/TeamVisualboard';
import TournamentResults from '../components/app/TournamentResults';
import ZoomIntro from '@/hooks/intro'
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';
const API = `${BACKEND_URL}/api`;

const AudienceView = () => {
  const [tournament, setTournament] = useState({ status: 'idle' });
  const [leaderboard, setLeaderboard] = useState([]);
  const [currentMatch, setCurrentMatch] = useState(null);
  const [matchProgress, setMatchProgress] = useState(null);
  const { elementRef, playIntro } = ZoomIntro({
    scale: 2.5,
    duration: 1.5,
    hold: 1,
    ease:"power3.inOut",
  });

  const handleWsMessage = useCallback((data) => {
    switch (data.type) {
      case 'initial_state':
        setTournament(data.tournament);
        setLeaderboard(data.leaderboard || []);
        // Set current match if tournament is running and has a current match
        if (data.tournament?.current_match) {
          setCurrentMatch(data.tournament.current_match);
        }
        break;
      case 'tournament_started':
        playIntro();
        setTournament(prev => ({ ...prev, status: 'running' }));
        toast.success('Tournament Started!');
        break;
      case 'showdown_started':
        setTournament(prev => ({ ...prev, status: 'running' }));
        toast.success('Tournament Started!');
        break;
      case 'match_started':
        setCurrentMatch(data.data);
        setMatchProgress(null);
        break;
      case 'match_progress':
        setMatchProgress(data.data);
        break;
      case 'match_completed':
        setLeaderboard(data.leaderboard);
        setMatchProgress(null);
        setCurrentMatch(null); // Clear match after completion
        break;
      case 'tournament_finished':
      case 'showdown_finished':
        setTournament(prev => ({ ...prev, status: 'finished' }));
        setLeaderboard(data.leaderboard);
        setCurrentMatch(null);
        setMatchProgress(null);
        toast.success('Tournament Finished!');
        break;
      case 'tournament_paused':
        setTournament(prev => ({ ...prev, status: 'paused' }));
        break;
      case 'tournament_resumed':
        setTournament(prev => ({ ...prev, status: 'running' }));
        break;
      case 'tournament_reset':
        setTournament({ status: 'idle' });
        setLeaderboard([]);
        setCurrentMatch(null);
        setMatchProgress(null);
        break;
      default:
        break;
    }
  }, [playIntro]);

  useWebSocket(handleWsMessage);

  // Initial data fetch
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statusRes, lbRes] = await Promise.all([
          axios.get(`${API}/tournament/status`),
          axios.get(`${API}/leaderboard`)
        ]);
        setTournament(statusRes.data);
        setLeaderboard(lbRes.data);
        // Set current match if tournament is running
        if (statusRes.data?.current_match) {
          setCurrentMatch(statusRes.data.current_match);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="min-h-screen p-8" data-testid="audience-view">
      {/* Header */}
      <motion.header 
        className="text-center mb-12"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      > 
        <div >
          <h1 ref={elementRef} className="font-display text-6xl md:text-8xl font-black tracking-tighter mb-4">
            <span className="neon-green">ALGO</span>
            <span className="neon-red">WAR</span>
          </h1>
          <p className="font-mono text-muted-foreground text-lg">
            PRISONER'S DILEMMA TOURNAMENT
          </p>
        </div>
        <div className="mt-4 flex items-center justify-center gap-4">
          <span className={`px-4 py-2 font-mono text-sm rounded ${
            tournament.status === 'running' ? 'bg-green-500/20 text-green-400 pulse-glow' :
            tournament.status === 'paused' ? 'bg-yellow-500/20 text-yellow-400' :
            tournament.status === 'finished' ? 'bg-blue-500/20 text-blue-400' :
            'bg-gray-500/20 text-gray-400'
          }`} data-testid="tournament-status">
            {tournament.status?.toUpperCase()}
          </span>
        </div>
      </motion.header>

      {/* Main Content */}
      <motion.div
        key={tournament.status}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
      >
        {tournament.status === 'finished' ? (
          // Tournament Finished - Show ONLY Results/Scoreboard
          <div className="max-w-7xl mx-auto">
            <TournamentResults leaderboard={leaderboard} tournament={tournament} />
          </div>
        ) : tournament.status === 'running' || tournament.status === 'paused' ? (
          // Tournament Running - Show ONLY Network Playground
          <div className="max-w-7xl mx-auto flex items-center justify-center min-h-[70vh]">
            <motion.div
              className="w-full max-w-4xl"
              key={currentMatch ? 'network-active' : 'network-waiting'}
              initial={{ opacity: 0, scale: 0.8, rotate: -5 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.8, ease: [0.34, 1.56, 0.64, 1] }}
            >
              <TeamVisualboard 
                teams={leaderboard} 
                currentMatch={currentMatch} 
                matchProgress={matchProgress} 
              />
            </motion.div>
          </div>
        ) : (
          // Idle - Show ONLY Waiting for Match component
          <div className="max-w-7xl mx-auto flex items-center justify-center min-h-[70vh]">
            <motion.div
              className="w-full max-w-2xl"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
            >
              <MatchVisualizer match={null} progress={null} />
            </motion.div>
          </div>
        )}
      </motion.div>


      {/* Footer */}
      <footer className="mt-12 text-center">
        <a 
          href="/admin" 
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors font-mono text-sm"
        >
          <Lock className="w-4 h-4" />
          ADMIN PANEL
        </a>
      </footer>
    </div>
  );
}
export default AudienceView;
