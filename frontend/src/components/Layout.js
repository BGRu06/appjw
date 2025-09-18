import React, { useContext } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AuthContext } from '../App';
import { 
  Languages, 
  MessageCircleQuestion, 
  Book, 
  User, 
  LogOut, 
  Sun, 
  Moon,
  ArrowRightLeft,
  Globe
} from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout, darkMode, toggleDarkMode } = useContext(AuthContext);
  const location = useLocation();

  const navigation = [
    {
      name: 'Română → Franceză',
      path: '/translate-ro-fr',
      icon: Languages,
      color: 'from-blue-500 to-purple-600'
    },
    {
      name: 'Franceză → Română', 
      path: '/translate-fr-ro',
      icon: ArrowRightLeft,
      color: 'from-purple-500 to-pink-600'
    },
    {
      name: 'Întrebări JW.org',
      path: '/jw-questions',
      icon: MessageCircleQuestion,
      color: 'from-green-500 to-teal-600'
    },
    {
      name: 'DEX Român & Francez',
      path: '/dex-search',
      icon: Book,
      color: 'from-orange-500 to-red-600'
    },
    {
      name: 'Profilul Meu',
      path: '/profile',
      icon: User,
      color: 'from-indigo-500 to-blue-600'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-gray-800 dark:to-indigo-900 transition-all duration-500">
      {/* Header */}
      <header className="glass border-b border-white/20 dark:border-gray-700/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="heading-primary text-xl font-bold text-gradient">
                  Language Bridge
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Româna ↔ Franceză
                </p>
              </div>
            </div>

            {/* User actions */}
            <div className="flex items-center space-x-4">
              <button
                onClick={toggleDarkMode}
                className="p-2 rounded-lg glass hover:bg-white/20 dark:hover:bg-gray-700/20 transition-all duration-200 btn-hover"
              >
                {darkMode ? 
                  <Sun className="w-5 h-5 text-yellow-500" /> : 
                  <Moon className="w-5 h-5 text-indigo-600" />
                }
              </button>
              
              <div className="flex items-center space-x-3 text-sm">
                <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium">
                    {user?.username?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="hidden sm:block heading-secondary font-medium">
                  {user?.username}
                </span>
              </div>
              
              <button
                onClick={logout}
                className="p-2 rounded-lg glass hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 transition-all duration-200 btn-hover"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <nav className="lg:col-span-1">
            <div className="glass rounded-2xl p-6 sticky top-24">
              <h2 className="heading-secondary text-lg font-semibold mb-6 text-center">
                Funcționalități
              </h2>
              <div className="space-y-3">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;
                  
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={`
                        group flex items-center px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                        ${isActive 
                          ? `bg-gradient-to-r ${item.color} text-white shadow-lg` 
                          : 'text-gray-700 dark:text-gray-300 hover:bg-white/50 dark:hover:bg-gray-700/50'
                        }
                      `}
                    >
                      <Icon className={`
                        mr-3 h-5 w-5 transition-transform duration-200 group-hover:scale-110
                        ${isActive ? 'text-white' : 'text-gray-500 dark:text-gray-400'}
                      `} />
                      <span className="truncate">{item.name}</span>
                      {isActive && (
                        <div className="ml-auto w-2 h-2 bg-white rounded-full animate-pulse" />
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          </nav>

          {/* Main Content Area */}
          <main className="lg:col-span-3">
            <div className="glass rounded-2xl p-8 slide-in min-h-[600px]">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default Layout;