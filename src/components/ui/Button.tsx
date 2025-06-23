import React from 'react';
import { DivideIcon as LucideIcon } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  icon?: LucideIcon;
  loading?: boolean;
  neonGlow?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  neonGlow = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 active:scale-95';
  
  const variants = {
    primary: `bg-[#00FFE5] text-gray-900 hover:bg-[#00FFE5]/90 focus:ring-[#00FFE5] font-semibold ${neonGlow ? 'shadow-[0_0_30px_rgba(0,255,229,0.6)] hover:shadow-[0_0_40px_rgba(0,255,229,0.8)]' : 'hover:shadow-[0_0_20px_rgba(0,255,229,0.4)]'}`,
    secondary: `bg-[#FF006E] text-white hover:bg-[#FF006E]/90 focus:ring-[#FF006E] font-semibold ${neonGlow ? 'shadow-[0_0_30px_rgba(255,0,110,0.6)] hover:shadow-[0_0_40px_rgba(255,0,110,0.8)]' : 'hover:shadow-[0_0_20px_rgba(255,0,110,0.4)]'}`,
    outline: 'border-2 border-[#00FFE5] text-[#00FFE5] hover:bg-[#00FFE5] hover:text-gray-900 focus:ring-[#00FFE5] font-medium hover:shadow-[0_0_20px_rgba(0,255,229,0.3)]',
    ghost: 'text-gray-300 hover:text-[#00FFE5] hover:bg-gray-800/50 focus:ring-gray-600 backdrop-blur-sm'
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
    xl: 'px-8 py-4 text-lg'
  };

  return (
    <button
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {Icon && !loading && <Icon className="w-4 h-4 mr-2" />}
      {children}
    </button>
  );
};