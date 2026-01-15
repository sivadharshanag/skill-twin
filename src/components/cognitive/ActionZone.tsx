import { motion } from 'framer-motion';
import { Target, Timer, MessageSquare, Map, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ActionButtonProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  delay: number;
  onClick?: () => void;
}

function ActionButton({ icon, label, description, delay, onClick }: ActionButtonProps) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="group glass-card p-5 text-left w-full transition-all duration-300 hover:border-primary/40 hover:glow-effect"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
            {icon}
          </div>
          <div>
            <h3 className="font-display font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
              {label}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {description}
            </p>
          </div>
        </div>
        <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
      </div>
    </motion.button>
  );
}

export default function ActionZone() {
  const navigate = useNavigate();

  const actions = [
    {
      icon: <Target className="w-5 h-5 text-primary" />,
      label: 'Practice Weak Skill',
      description: 'Focus on edge-case thinking with targeted exercises',
      onClick: () => navigate('/practice?focus=weak'),
    },
    {
      icon: <Timer className="w-5 h-5 text-primary" />,
      label: 'Test Under Pressure',
      description: 'Simulate interview conditions with time constraints',
      onClick: () => navigate('/practice?mode=timed'),
    },
    {
      icon: <MessageSquare className="w-5 h-5 text-primary" />,
      label: 'Explain Before Coding',
      description: 'Verbalize your approach to strengthen problem decomposition',
      onClick: () => navigate('/practice?explain=true'),
    },
    {
      icon: <Map className="w-5 h-5 text-primary" />,
      label: 'View Personalized Roadmap',
      description: 'See your AI-curated learning path based on performance',
      onClick: () => navigate('/roadmap'),
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.6 }}
    >
      <div className="flex items-center gap-3 mb-5">
        <h2 className="font-display text-lg font-semibold text-foreground">
          Action Zone
        </h2>
        <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {actions.map((action, index) => (
          <ActionButton
            key={action.label}
            icon={action.icon}
            label={action.label}
            description={action.description}
            delay={0.7 + index * 0.1}
            onClick={action.onClick}
          />
        ))}
      </div>
    </motion.div>
  );
}
