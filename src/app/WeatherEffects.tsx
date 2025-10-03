"use client";

import React, { useEffect, useRef } from "react";

type WeatherType = "rain" | "snow" | "sunny" | "cloudy" | "stormy" | "windy" | "foggy";

type WeatherEffectsProps = {
  weatherType: WeatherType;
  intensity: "light" | "medium" | "heavy";
  isActive: boolean;
};

export default function WeatherEffects({ weatherType, intensity, isActive }: WeatherEffectsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const particlesRef = useRef<any[]>([]);

  useEffect(() => {
    if (!isActive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Particle system based on weather type
    const createParticles = () => {
      particlesRef.current = [];
      const particleCount = intensity === "heavy" ? 200 : intensity === "medium" ? 100 : 50;

      for (let i = 0; i < particleCount; i++) {
        particlesRef.current.push(createParticle());
      }
    };

    const createParticle = () => {
      const baseSpeed = intensity === "heavy" ? 8 : intensity === "medium" ? 5 : 3;
      
      switch (weatherType) {
        case "rain":
          return {
            x: Math.random() * canvas.width,
            y: -10,
            vx: (Math.random() - 0.5) * 2,
            vy: baseSpeed + Math.random() * 3,
            size: Math.random() * 2 + 1,
            opacity: Math.random() * 0.6 + 0.4,
            type: "rain"
          };
        case "snow":
          return {
            x: Math.random() * canvas.width,
            y: -10,
            vx: (Math.random() - 0.5) * 1,
            vy: baseSpeed * 0.5 + Math.random() * 2,
            size: Math.random() * 3 + 2,
            opacity: Math.random() * 0.8 + 0.2,
            type: "snow",
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.1
          };
        case "sunny":
          return {
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            size: Math.random() * 3 + 1,
            opacity: Math.random() * 0.3 + 0.1,
            type: "sunny",
            life: Math.random() * 200 + 100
          };
        case "windy":
          return {
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: baseSpeed + Math.random() * 3,
            vy: (Math.random() - 0.5) * 2,
            size: Math.random() * 4 + 2,
            opacity: Math.random() * 0.4 + 0.2,
            type: "windy",
            life: Math.random() * 150 + 50
          };
        case "foggy":
          return {
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 0.3,
            vy: (Math.random() - 0.5) * 0.3,
            size: Math.random() * 20 + 10,
            opacity: Math.random() * 0.1 + 0.05,
            type: "foggy",
            life: Math.random() * 300 + 200
          };
        default:
          return {
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: 0,
            vy: 0,
            size: 1,
            opacity: 0,
            type: "none"
          };
      }
    };

    const updateParticles = () => {
      particlesRef.current = particlesRef.current.filter(particle => {
        particle.x += particle.vx;
        particle.y += particle.vy;

        if (particle.life !== undefined) {
          particle.life--;
          if (particle.life <= 0) return false;
        }

        // Reset particles that go off screen
        if (particle.y > canvas.height + 10 || particle.x < -10 || particle.x > canvas.width + 10) {
          if (weatherType === "rain" || weatherType === "snow") {
            particle.x = Math.random() * canvas.width;
            particle.y = -10;
          } else {
            return false;
          }
        }

        return true;
      });

      // Add new particles
      if (particlesRef.current.length < (intensity === "heavy" ? 200 : intensity === "medium" ? 100 : 50)) {
        particlesRef.current.push(createParticle());
      }
    };

    const drawParticles = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particlesRef.current.forEach(particle => {
        ctx.save();
        ctx.globalAlpha = particle.opacity;

        switch (particle.type) {
          case "rain":
            ctx.strokeStyle = "#4A90E2";
            ctx.lineWidth = particle.size;
            ctx.beginPath();
            ctx.moveTo(particle.x, particle.y);
            ctx.lineTo(particle.x + particle.vx * 2, particle.y + particle.vy * 2);
            ctx.stroke();
            break;

          case "snow":
            particle.rotation += particle.rotationSpeed;
            ctx.translate(particle.x, particle.y);
            ctx.rotate(particle.rotation);
            ctx.fillStyle = "#FFFFFF";
            ctx.beginPath();
            ctx.arc(0, 0, particle.size, 0, Math.PI * 2);
            ctx.fill();
            break;

          case "sunny":
            ctx.fillStyle = "#FFD700";
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            ctx.fill();
            break;

          case "windy":
            ctx.strokeStyle = "#E0E0E0";
            ctx.lineWidth = particle.size;
            ctx.beginPath();
            ctx.moveTo(particle.x, particle.y);
            ctx.lineTo(particle.x + particle.vx * 3, particle.y + particle.vy * 3);
            ctx.stroke();
            break;

          case "foggy":
            ctx.fillStyle = "#C0C0C0";
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            ctx.fill();
            break;
        }

        ctx.restore();
      });
    };

    const animate = () => {
      updateParticles();
      drawParticles();
      animationRef.current = requestAnimationFrame(animate);
    };

    createParticles();
    animate();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [weatherType, intensity, isActive]);

  if (!isActive) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-40"
      style={{ background: "transparent" }}
    />
  );
}
