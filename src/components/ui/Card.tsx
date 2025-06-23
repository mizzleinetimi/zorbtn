import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  neonBorder?: boolean;
}

export const Card: React.FC<CardProps> = ({ 
  children, 
  className = '', 
  neonBorder = false 
}) => {
  const borderClass = neonBorder 
    ? 'border-[#00FFE5] shadow-[0_0_20px_rgba(0,255,229,0.3)] bg-gray-800/80 backdrop-blur-sm' 
    : 'border-gray-700/50 bg-gray-800/60 backdrop-blur-sm';

  return (
    <div className={`border rounded-xl transition-all duration-300 hover:border-gray-600/50 ${borderClass} ${className}`}>
      {children}
    </div>
  );
};

export const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({ 
  children, 
  className = '' 
}) => {
  return (
    <div className={`p-6 pb-4 ${className}`}>
      {children}
    </div>
  );
};

export const CardContent: React.FC<{ children: React.ReactNode; className?: string }> = ({ 
  children, 
  className = '' 
}) => {
  return (
    <div className={`p-6 pt-0 ${className}`}>
      {children}
    </div>
  );
};

export const CardTitle: React.FC<{ children: React.ReactNode; className?: string }> = ({ 
  children, 
  className = '' 
}) => {
  return (
    <h3 className={`text-xl font-semibold text-white ${className}`}>
      {children}
    </h3>
  );
};