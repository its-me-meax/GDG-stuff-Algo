import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

const TeamVisualboard = ({
  teams = [],
  currentMatch = null, // { teams: ["A","B","C"] }
  matchProgress = null,
  minimized = false,
}) => {
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const timeRef = useRef(0);

  const lastMatchRef = useRef(null);
  const matchStartTimeRef = useRef(null);
  const displayTimeoutRef = useRef(null);

  const [displayedMatch, setDisplayedMatch] = useState(null);

  /* -------------------------------------------
     Match persistence (minimum 5s display)
  ------------------------------------------- */
  useEffect(() => {
    if (displayTimeoutRef.current) {
      clearTimeout(displayTimeoutRef.current);
      displayTimeoutRef.current = null;
    }

    if (currentMatch) {
      matchStartTimeRef.current = Date.now();
      lastMatchRef.current = currentMatch;
      setDisplayedMatch(currentMatch);
    } else if (lastMatchRef.current && matchStartTimeRef.current) {
      const elapsed = Date.now() - matchStartTimeRef.current;
      const minDisplay = 5000;

      if (elapsed < minDisplay) {
        displayTimeoutRef.current = setTimeout(() => {
          setDisplayedMatch(null);
          lastMatchRef.current = null;
          matchStartTimeRef.current = null;
        }, minDisplay - elapsed);
      } else {
        setDisplayedMatch(null);
        lastMatchRef.current = null;
        matchStartTimeRef.current = null;
      }
    }

    return () => {
      if (displayTimeoutRef.current) {
        clearTimeout(displayTimeoutRef.current);
      }
    };
  }, [currentMatch]);

  /* -------------------------------------------
     Canvas Rendering
  ------------------------------------------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    const CENTER = { x: width / 2, y: height / 2 };
    const BASE_RADIUS = Math.min(width, height) * 0.4;
    const RADIUS = minimized ? BASE_RADIUS * 0.85 : BASE_RADIUS;

    /* ---- Team positions ---- */
    const teamPositions = teams.map((team, i) => {
      const angle = (i / teams.length) * Math.PI * 2 - Math.PI / 2;
      return {
        x: CENTER.x + Math.cos(angle) * RADIUS,
        y: CENTER.y + Math.sin(angle) * RADIUS,
        team,
        index: i,
      };
    });

    const activeMatch = displayedMatch || currentMatch;
    // Support both old format (teams array) and new format (team_a, team_b, team_c)
    let activeTeams = [];
    if (activeMatch) {
      if (activeMatch.teams) {
        activeTeams = activeMatch.teams.map(t =>
          typeof t === "string" ? t.toLowerCase() : t
        );
      } else {
        // 3-player format
        if (activeMatch.team_a) activeTeams.push(activeMatch.team_a.toLowerCase());
        if (activeMatch.team_b) activeTeams.push(activeMatch.team_b.toLowerCase());
        if (activeMatch.team_c) activeTeams.push(activeMatch.team_c.toLowerCase());
      }
    }

    /* ---- Connections (supports N-team clashes) ---- */
    const getConnections = () => {
      const connections = [];

      for (let i = 0; i < teamPositions.length; i++) {
        for (let j = i + 1; j < teamPositions.length; j++) {
          const nameA = teamPositions[i].team?.name;
          const nameB = teamPositions[j].team?.name;

          const isActive =
            activeTeams.includes(nameA?.toLowerCase()) &&
            activeTeams.includes(nameB?.toLowerCase());

          connections.push({
            a: i,
            b: j,
            active: isActive,
          });
        }
      }
      return connections;
    };

    /* ---- Drawing helpers ---- */
    const drawConnection = (A, B, phase, active) => {
      // Make all lines blink when tournament is running
      const blinkSpeed = 0.2;
      const blinkPhase = timeRef.current * blinkSpeed + phase;
      
      if (active) {
        // Enhanced animation for active connections (teams in current match)
        const pulseSpeed = 0.15;
        const alpha = 0.7 + 0.3 * Math.abs(Math.sin(blinkPhase * pulseSpeed * 2));
        const width = 5 + 4 * Math.abs(Math.sin(blinkPhase * pulseSpeed));
        
        // Create gradient for active connections
        const gradient = ctx.createLinearGradient(A.x, A.y, B.x, B.y);
        gradient.addColorStop(0, `rgba(0, 255, 148, ${alpha})`);
        gradient.addColorStop(0.5, `rgba(255, 80, 80, ${alpha})`);
        gradient.addColorStop(1, `rgba(0, 255, 148, ${alpha})`);
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = width;
        ctx.shadowBlur = 35;
        ctx.shadowColor = "rgba(0, 255, 148, 0.9)";
      } else {
        // Blinking lines for all connections when tournament is running
        const alpha = 0.3 + 0.4 * Math.abs(Math.sin(blinkPhase));
        const width = 2 + 1.5 * Math.abs(Math.sin(blinkPhase * 0.8));
        
        ctx.strokeStyle = `rgba(0, 255, 255, ${alpha})`;
        ctx.lineWidth = width;
        ctx.shadowBlur = 10 + 8 * Math.abs(Math.sin(blinkPhase));
        ctx.shadowColor = "rgba(0, 255, 255, 0.6)";
      }

      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
    };

    const drawTeam = (pos, team, active=false) => {
      const pulseSpeed = 0.12;
      const pulsePhase = timeRef.current * pulseSpeed;
      
      if (active) {
        // Enhanced pulsing glow for active teams
        ctx.shadowBlur = 30;
        ctx.shadowColor = "#00FF94";

        const pulse = 0.4 + 0.3 * Math.abs(Math.sin(pulsePhase));
        ctx.strokeStyle = `rgba(0, 255, 148, ${pulse})`;
        ctx.lineWidth = 3 + 2 * Math.abs(Math.sin(pulsePhase * 0.5));

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 20, 0, Math.PI * 2);
        ctx.stroke();
        
        // Inner glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = "rgba(255, 80, 80, 0.6)";
        ctx.strokeStyle = `rgba(255, 80, 80, ${pulse * 0.6})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 15, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Main circle
      ctx.fillStyle = active ? "#00FF94" : "#fff";
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, active ? 14 : 12, 0, Math.PI * 2);
      ctx.fill();

      // Inner dot
      ctx.fillStyle = "#030303";
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;

      if (team && (!minimized || active)) {
        ctx.fillStyle = active ? "#00FF94" : "#fff";
        ctx.font = `bold ${
          minimized ? (active ? 11 : 9) : active ? 14 : 12
        }px monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        
        // Add glow to active team names
        if (active) {
          ctx.shadowBlur = 10;
          ctx.shadowColor = "#00FF94";
        }

        const label =
          minimized && !active
            ? team.name.substring(0, 4)
            : team.name;

        ctx.fillText(label, pos.x, pos.y + 24);
        ctx.shadowBlur = 0;
      }
    };

    /* ---- Animation loop ---- */
    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      if (!teams.length) {
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.font = "20px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Waiting for teams...", CENTER.x, CENTER.y);
        animationFrameRef.current = requestAnimationFrame(animate);
        return;
      }

      const connections = getConnections();

      // Show "Waiting for match..." if no active match but teams exist (draw after connections)
      if (!activeMatch && teams.length > 0) {
        const pulse = 0.5 + 0.3 * Math.abs(Math.sin(timeRef.current * 0.1));
        ctx.fillStyle = `rgba(0, 255, 148, ${pulse})`;
        ctx.font = "bold 18px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowBlur = 15;
        ctx.shadowColor = "rgba(0, 255, 148, 0.8)";
        ctx.fillText("Waiting for match to start...", CENTER.x, CENTER.y - 20);
        ctx.shadowBlur = 0;
      }

      connections.forEach((c, i) => {
        drawConnection(
          teamPositions[c.a],
          teamPositions[c.b],
          timeRef.current * 0.08 + i,
          c.active
        );
      });

      teamPositions.forEach((pos) => {
        drawTeam(
          pos,
          pos.team,
          activeTeams.includes(pos.team?.name)
        );
      });

      timeRef.current++;
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [teams, currentMatch, displayedMatch, minimized]);

  const canvasSize = minimized ? 400 : 700;

  // Show network if tournament is running (even without active match) or if there are teams
  // The network will show all teams, with active connections highlighted when match is active

  return (
    <motion.div 
      className={`cyber-card ${minimized ? "p-1" : "p-4"}`}
      initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ duration: 0.8, ease: [0.34, 1.56, 0.64, 1] }}
    >
      <div className="text-center mb-1">
        <motion.span 
          className="text-muted-foreground font-display neon-cyan text-xl"
          animate={{
            textShadow: [
              "0 0 10px rgba(0, 255, 255, 0.5)",
              "0 0 20px rgba(0, 255, 255, 0.8)",
              "0 0 10px rgba(0, 255, 255, 0.5)",
            ]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          WAR PLAYGROUND
        </motion.span>
      </div>

      <canvas
        ref={canvasRef}
        width={canvasSize}
        height={canvasSize}
        style={{
          width: "100%",
          maxWidth: canvasSize,
          margin: "0 auto",
          display: "block",
          background: "transparent",
          transition: "width 0.8s ease, height 0.8s ease",
        }}
      />
    </motion.div>
  );
};

export default TeamVisualboard;
