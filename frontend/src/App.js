import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import "./App.css";

// Import components
import Layout from "./components/Layout";
import Login from "./pages/Login";
import TranslateRoFr from "./pages/TranslateRoFr";
import TranslateFrRo from "./pages/TranslateFrRo";
import JWQuestions from "./pages/JWQuestions";
import DEXSearch from "./pages/DEXSearch";
import Profile from "./pages/Profile";

// Auth Context
export const AuthContext = React.createContext();

const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    // Check for saved auth token
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    const savedDarkMode = localStorage.getItem('darkMode');
    
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
    }
    
    if (savedDarkMode) {
      setDarkMode(JSON.parse(savedDarkMode));
    }
    
    setLoading(false);
  }, []);

  useEffect(() => {
    // Apply dark mode to document
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
  }, [darkMode]);

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, darkMode, toggleDarkMode }}>
      <BrowserRouter>
        <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'dark' : ''}`}>
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              className: darkMode ? 'dark-toast' : 'light-toast',
            }}
          />
          <Routes>
            <Route 
              path="/login" 
              element={user ? <Navigate to="/" /> : <Login />} 
            />
            <Route 
              path="/*" 
              element={
                user ? (
                  <Layout>
                    <Routes>
                      <Route path="/" element={<TranslateRoFr />} />
                      <Route path="/translate-ro-fr" element={<TranslateRoFr />} />
                      <Route path="/translate-fr-ro" element={<TranslateFrRo />} />
                      <Route path="/jw-questions" element={<JWQuestions />} />
                      <Route path="/dex-search" element={<DEXSearch />} />
                      <Route path="/profile" element={<Profile />} />
                    </Routes>
                  </Layout>
                ) : (
                  <Navigate to="/login" />
                )
              } 
            />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthContext.Provider>
  );
};

export default App;