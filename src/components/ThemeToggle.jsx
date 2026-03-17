import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import './ThemeToggle.css';

const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="theme-toggle"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      <div className="theme-toggle-icon">
        {theme === 'dark' ? (
          <Sun className="icon" size={18} strokeWidth={1.5} />
        ) : (
          <Moon className="icon" size={18} strokeWidth={1.5} />
        )}
      </div>
    </button>
  );
};

export default ThemeToggle;
