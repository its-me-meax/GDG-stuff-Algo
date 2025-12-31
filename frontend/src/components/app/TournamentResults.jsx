import { motion } from "framer-motion";
import { Trophy, Crown, Award, TrendingUp } from "lucide-react";
import { useEffect, useRef } from "react";
import gsap from "gsap";

const TournamentResults = ({ leaderboard, tournament }) => {
  const containerRef = useRef(null);
  const winnerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0, scale: 0.95 },
        { opacity: 1, scale: 1, duration: 1, ease: "power3.out" }
      );
    }
  }, []);

  useEffect(() => {
    if (winnerRef.current && leaderboard.length > 0) {
      gsap.fromTo(
        winnerRef.current,
        { scale: 0, rotation: -180 },
        { 
          scale: 1, 
          rotation: 0, 
          duration: 1.2, 
          ease: "back.out(1.7)",
          delay: 0.3
        }
      );
    }
  }, [leaderboard]);

  if (!leaderboard || leaderboard.length === 0) {
    return null;
  }

  const winner = leaderboard[0];
  const topThree = leaderboard.slice(0, 3);

  return (
    <div ref={containerRef} className="space-y-8">
      {/* Winner Announcement */}
      <motion.div
        ref={winnerRef}
        className="cyber-card p-8 text-center"
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
      >
        <motion.div
          animate={{
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <Crown className="w-16 h-16 mx-auto mb-4 neon-gold" />
          <h2 className="font-display text-4xl neon-gold mb-2">
            TOURNAMENT CHAMPION
          </h2>
          <h3 className="font-display text-5xl neon-green mb-4">
            {winner.name}
          </h3>
          <div className="flex items-center justify-center gap-6 text-2xl">
            <div>
              <span className="text-muted-foreground font-mono text-sm">SCORE</span>
              <div className="neon-green text-4xl font-black">{winner.total_score}</div>
            </div>
            <div>
              <span className="text-muted-foreground font-mono text-sm">COOP %</span>
              <div className="neon-cyan text-4xl font-black">{winner.cooperation_pct}%</div>
            </div>
            <div>
              <span className="text-muted-foreground font-mono text-sm">MATCHES</span>
              <div className="text-4xl font-black">{winner.matches_played}</div>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Top 3 Podium */}
      <div className="cyber-card p-6">
        <h3 className="font-display text-2xl neon-cyan mb-6 flex items-center gap-2">
          <Award className="w-6 h-6" />
          FINAL STANDINGS
        </h3>
        <div className="grid grid-cols-3 gap-4">
          {topThree.map((team, idx) => {
            const positions = [1, 0, 2]; // 2nd place in middle, 1st on left, 3rd on right
            const position = positions[idx];
            const isWinner = position === 0;
            
            return (
              <motion.div
                key={team.id}
                className={`text-center ${isWinner ? 'order-2' : position === 1 ? 'order-1' : 'order-3'}`}
                initial={{ opacity: 0, y: 100 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + idx * 0.2, duration: 0.6 }}
              >
                <motion.div
                  className={`cyber-card p-6 ${
                    isWinner 
                      ? 'border-2 border-primary shadow-lg shadow-primary/50' 
                      : ''
                  }`}
                  animate={isWinner ? {
                    boxShadow: [
                      '0 0 20px rgba(0, 255, 148, 0.5)',
                      '0 0 40px rgba(0, 255, 148, 0.8)',
                      '0 0 20px rgba(0, 255, 148, 0.5)',
                    ]
                  } : {}}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                >
                  <div className="text-6xl mb-2">
                    {position === 0 ? '🥇' : position === 1 ? '🥈' : '🥉'}
                  </div>
                  <div className={`font-display text-2xl mb-2 ${
                    isWinner ? 'neon-gold' : 'neon-cyan'
                  }`}>
                    #{team.rank}
                  </div>
                  <div className="font-display text-xl mb-3 truncate">
                    {team.name}
                  </div>
                  <div className="neon-green text-3xl font-black mb-2">
                    {team.total_score}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {team.cooperation_pct}% Coop
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Tournament Stats */}
      {tournament && (
        <motion.div
          className="cyber-card p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          <h3 className="font-display text-xl neon-cyan mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            TOURNAMENT STATISTICS
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-muted-foreground font-mono text-sm mb-1">TOTAL MATCHES</div>
              <div className="text-3xl font-black neon-green">
                {tournament.total_matches || tournament.matches_completed?.length || 0}
              </div>
            </div>
            <div className="text-center">
              <div className="text-muted-foreground font-mono text-sm mb-1">TEAMS</div>
              <div className="text-3xl font-black neon-cyan">
                {leaderboard.length}
              </div>
            </div>
            <div className="text-center">
              <div className="text-muted-foreground font-mono text-sm mb-1">AVG COOP</div>
              <div className="text-3xl font-black">
                {leaderboard.length > 0
                  ? Math.round(
                      leaderboard.reduce((sum, t) => sum + t.cooperation_pct, 0) / leaderboard.length
                    )
                  : 0}%
              </div>
            </div>
            <div className="text-center">
              <div className="text-muted-foreground font-mono text-sm mb-1">TOTAL SCORE</div>
              <div className="text-3xl font-black neon-green">
                {leaderboard.reduce((sum, t) => sum + t.total_score, 0)}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default TournamentResults;

