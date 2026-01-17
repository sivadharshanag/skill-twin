import { useMemo } from "react";
import { SkillData } from "@/context/SkillTwinContext";

interface SkillRadarChartProps {
  skills: SkillData[];
  maxSkills?: number;
}

export const SkillRadarChart = ({ skills, maxSkills = 6 }: SkillRadarChartProps) => {
  const chartData = useMemo(() => {
    const topSkills = skills.slice(0, maxSkills);
    const center = 150;
    const radius = 120;
    const angleStep = (Math.PI * 2) / topSkills.length;

    const points = topSkills.map((skill, index) => {
      const angle = index * angleStep - Math.PI / 2;
      const value = skill.mastery / 100;
      const x = center + radius * value * Math.cos(angle);
      const y = center + radius * value * Math.sin(angle);
      return { x, y, angle, skill, value };
    });

    return { points, center, radius, angleStep, topSkills };
  }, [skills, maxSkills]);

  const { points, center, radius, topSkills } = chartData;

  // Create polygon path
  const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ') + ' Z';

  // Grid circles
  const gridLevels = [0.25, 0.5, 0.75, 1.0];

  return (
    <div className="relative w-full aspect-square">
      <svg viewBox="-20 -20 340 340" className="w-full h-full">
        {/* Grid circles */}
        {gridLevels.map((level, i) => (
          <circle
            key={i}
            cx={center}
            cy={center}
            r={radius * level}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-muted-foreground/20"
            strokeDasharray={i === gridLevels.length - 1 ? "0" : "2,2"}
          />
        ))}

        {/* Axis lines */}
        {points.map((point, i) => {
          const angle = i * (Math.PI * 2) / topSkills.length - Math.PI / 2;
          const endX = center + radius * Math.cos(angle);
          const endY = center + radius * Math.sin(angle);
          
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={endX}
              y2={endY}
              stroke="currentColor"
              strokeWidth="1"
              className="text-muted-foreground/30"
            />
          );
        })}

        {/* Skill value polygon */}
        <path
          d={pathData}
          className="text-primary fill-primary/30 stroke-primary"
          strokeWidth="2"
        />

        {/* Data points */}
        {points.map((point, i) => (
          <g key={i}>
            <circle
              cx={point.x}
              cy={point.y}
              r="4"
              fill="currentColor"
              className={
                point.skill.status === 'strong' ? 'text-ready' :
                point.skill.status === 'developing' ? 'text-caution' :
                'text-warning'
              }
            />
          </g>
        ))}

        {/* Skill labels */}
        {points.map((point, i) => {
          const angle = i * (Math.PI * 2) / topSkills.length - Math.PI / 2;
          const labelDistance = radius + 30;
          const labelX = center + labelDistance * Math.cos(angle);
          const labelY = center + labelDistance * Math.sin(angle);
          
          // Truncate long skill names
          const displayName = point.skill.name.length > 12 
            ? point.skill.name.substring(0, 12) + '...'
            : point.skill.name;
          
          return (
            <text
              key={i}
              x={labelX}
              y={labelY}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-[11px] font-medium fill-foreground"
              style={{ maxWidth: '60px' }}
            >
              <title>{point.skill.name}</title>
              {displayName}
            </text>
          );
        })}

        {/* Percentage labels */}
        {points.map((point, i) => (
          <text
            key={`val-${i}`}
            x={point.x}
            y={point.y - 10}
            textAnchor="middle"
            className="text-[10px] font-bold fill-foreground"
          >
            {Math.round(point.skill.mastery)}%
          </text>
        ))}
      </svg>
    </div>
  );
};
