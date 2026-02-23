'use client';

'use client';

import React, { memo, useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Play, 
  Pause, 
  Volume2, 
  Music, 
  Upload, 
  Download,
  Settings,
  User,
  Menu,
  X,
  Search,
  Bell,
  Sun,
  Moon
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface HeaderProps {
  user?: {
    name: string;
    avatar?: string;
  };
  onToggleTheme?: () => void;
  onOpenLibrary?: () => void;
  onOpenSettings?: () => void;
  onSearch?: (query: string) => void;
  className?: string;
}

const Header = memo(function Header({
  user,
  onToggleTheme,
  onOpenLibrary,
  onOpenSettings,
  onSearch,
  className
}: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [hasNotifications, setHasNotifications] = useState(false);

  const handleSearch = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.(searchQuery);
  }, [searchQuery, onSearch]);

  const handleThemeToggle = useCallback(() => {
    setIsDarkMode(prev => !prev);
    onToggleTheme?.();
  }, [onToggleTheme]);

  const handleMenuToggle = useCallback(() => {
    setIsMenuOpen(prev => !prev);
  }, []);

  const handleLibraryClick = useCallback(() => {
    onOpenLibrary?.();
    setIsMenuOpen(false);
  }, [onOpenLibrary]);

  const handleSettingsClick = useCallback(() => {
    onOpenSettings?.();
    setIsMenuOpen(false);
  }, [onOpenSettings]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <header className={cn(
      "sticky top-0 z-50 w-full border-b border-gray-800 bg-gradient-to-r from-gray-900 to-gray-950 backdrop-blur-lg supports-[backdrop-filter]:bg-gray-900/80",
      className
    )}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo and Brand */}
          <div className="flex items-center">
            <button
              onClick={handleMenuToggle}
              className="mr-4 rounded-md p-2 text-gray-400 hover:bg-gray-800 hover:text-white md:hidden"
              aria-label="Toggle menu"
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>

            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-red-500 to-blue-500 opacity-75 blur" />
                <div className="relative flex h-10 w-10 items-center justify-center rounded-lg bg-gray-900">
                  <Music className="h-6 w-6 text-white" />
                </div>
              </div>
              
              <div>
                <h1 className="text-xl font-bold text-white">
                  MixStation Dual
                </h1>
                <p className="text-xs text-gray-400">
                  Tu estudio de DJ en el navegador
                </p>
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex md:items-center md:space-x-8">
            <button
              onClick={handleLibraryClick}
              className="flex items-center space-x-2 rounded-lg px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white"
            >
              <Music className="h-4 w-4" />
              <span>Biblioteca</span>
            </button>

            <button
              onClick={() => {}}
              className="flex items-center space-x-2 rounded-lg px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white"
            >
              <Upload className="h-4 w-4" />
              <span>Cargar Pista</span>
            </button>

            <button
              onClick={() => {}}
              className="flex items-center space-x-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              <div className="h-3 w-3 rounded-full bg-white" />
              <span>Grabar</span>
            </button>
          </nav>

          {/* Right Section */}
          <div className="flex items-center space-x-4">
            {/* Search */}
            <form onSubmit={handleSearch} className="hidden sm:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar pistas..."
                  className="w-full min-w-[200px] rounded-lg border border-gray-700 bg-gray-800 py-2 pl-10 pr-4 text-sm text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  aria-label="Search tracks"
                />
              </div>
            </form>

            {/* Theme Toggle */}
            <button
              onClick={handleThemeToggle}
              className="rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white"
              aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDarkMode ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>

            {/* Notifications */}
            <button
              onClick={() => setHasNotifications(false)}
              className="relative rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {hasNotifications && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />
              )}
            </button>

            {/* Settings */}
            <button
              onClick={handleSettingsClick}
              className="rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white"
              aria-label="Settings"
            >
              <Settings className="h-5 w-5" />
            </button>

            {/* User Profile */}
            {user ? (
              <button
                onClick={() => {}}
                className="flex items-center space-x-3 rounded-lg p-2 hover:bg-gray-800"
                aria-label="User profile"
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h -8 w -8 rounded-full"
                  />
                ) : (
                  <div className="flex h -8 w -8 items-center justify-center rounded-full bg-gradient-to-r from-blue1 -500 to-purple -500">
                    <User className="h -4 w -4 text-white" />
                  </div>
                )}
                <span className="hidden text-sm font-medium text-white lg:block">
                  {user.name}
                </span>
              </button>
            ) : (
              <button
                onClick={() => {}}
                className="rounded-lg bg-gradient-to-r from-blue -500 to-purple -500 px -4 py -2 text-sm font-medium text-white hover:opacity -90"
              >
                Iniciar Sesión
              </button>
            )}
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-gray -800 md:hidden"
          >
            <div className="space-y -1 py -3">
              {/* Mobile Search */}
              <form onSubmit={handleSearch} className="px -4">
                <div className="relative">
                  <Search className="absolute left -3 top -1/2 h -4 w -4 -translate-y -1/2 text-gray -400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar pistas..."
                    className="w-full rounded-lg border border-gray -700 bg-gray -800 py -2 pl -10 pr -4 text-sm text-white placeholder-gray -400 focus:border-blue -500 focus:outline-none focus:ring -1 focus:ring-blue -500"
                    aria-label="Search tracks"
                  />
                </div>
              </form>

              {/* Mobile Navigation Items */}
              <button
                onClick={handleLibraryClick}
                className="flex w-full items-center space-x -3 px -4 py -3 text-left text-sm font-medium text-gray -300 hover:bg-gray -800 hover:text-white"
              >
                <Music className="h -5 w -5" />
                <span>Biblioteca</span>
              </button>

              <button
                onClick={() => {}}
                className="flex w-full items-center space-x -3 px -4 py -3 text-left text-sm font-medium text-gray -300 hover:bg-gray -800 hover:text-white"
              >
                <Upload className="h -5 w -5" />
                <span>Cargar Pista</span>
              </button>

              <button
                onClick={() => {}}
                className="flex w-full items-center space-x -3 px -4 py -3 text-left text-sm font-medium text-white hover:bg-red -700"
              >
                <div className="flex h -6 w -6 items-center justify-center rounded-full bg-red -600">
                  <div className="h -3 w -3 rounded-full bg-white" />
                </div>
                <span>Grabar Mezcla</span>
              </button>

              <button
                onClick={() => {}}
                className="flex w-full items-center space-x -3 px -4 py -3 text-left text-sm font-medium text-gray -300 hover:bg-gray -800 hover:text-white"
              >
                <Download className="h -5 w -5" />
                <span>Exportar</span>
              </button>

              {!user && (
                <button
                  onClick={() => {}}
                  className="mx -4 mt -2 rounded-lg bg-gradient-to-r from-blue -500 to-purple -500 px -4 py -3 text-sm font-medium text-white hover:opacity -90"
                >
                  Iniciar Sesión para Guardar Mezclas
                </button>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Master Level Indicator */}
      <div className="h -1 bg-gradient-to-r from-transparent via-blue1 -500/50 to-transparent">
        <motion.div
          animate={{
            width: ['0%', '100%', '0%'],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "linear"
          }}
          className="h-full bg-gradient-to-r from-transparent via-blue1 -500 to-transparent"
        />
      </div>
    </header>
  );
});

export default Header;