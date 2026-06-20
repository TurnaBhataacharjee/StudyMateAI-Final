import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import './SplashScreen.css';

export default function SplashScreen({ onFinish }) {
  const [phase, setPhase] = useState('enter'); // enter → text → bar → exit

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('text'), 600);
    const t2 = setTimeout(() => setPhase('bar'),  1400);
    const t3 = setTimeout(() => setPhase('exit'), 2600);
    const t4 = setTimeout(() => onFinish(),       3200);
    return () => [t1, t2, t3, t4].forEach(clearTimeout);
  }, [onFinish]);

  return (
    <div className={`splash ${phase === 'exit' ? 'splash--exit' : ''}`}>
      {/* Ambient background blobs */}
      <div className="splash-blob splash-blob--1" />
      <div className="splash-blob splash-blob--2" />
      <div className="splash-blob splash-blob--3" />

      <div className="splash-content">
        {/* Icon */}
        <div className={`splash-icon ${phase !== 'enter' ? 'splash-icon--visible' : ''}`}>
          <div className="splash-icon-ring" />
          <BookOpen size={40} strokeWidth={1.5} />
        </div>

        {/* Title */}
        <div className={`splash-title ${phase === 'text' || phase === 'bar' ? 'splash-title--visible' : ''}`}>
          <span className="splash-title-study">Study</span>
          <span className="splash-title-mate">Mate</span>
          <span className="splash-title-ai"> AI</span>
        </div>

        {/* Tagline */}
        <p className={`splash-tagline ${phase === 'text' || phase === 'bar' ? 'splash-tagline--visible' : ''}`}>
          Your AI-powered study companion
        </p>

        {/* Loading bar */}
        <div className={`splash-bar-wrap ${phase === 'bar' ? 'splash-bar-wrap--visible' : ''}`}>
          <div className="splash-bar" />
        </div>
      </div>
    </div>
  );
}