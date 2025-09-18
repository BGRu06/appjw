import React, { useState } from 'react';
import { Book, Search, Loader2, Copy, RotateCcw, Globe } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DEXSearch = () => {
  const [activeLanguage, setActiveLanguage] = useState('ro');
  const [searchWord, setSearchWord] = useState('');
  const [definition, setDefinition] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchWord.trim()) {
      toast.error('Te rog introdu un cuvânt pentru căutare');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/dex/search`,
        {
          word: searchWord.trim(),
          language: activeLanguage
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setDefinition(response.data.definition);
      
      // Add to history
      const historyItem = {
        word: searchWord.trim(),
        language: activeLanguage,
        timestamp: new Date().toLocaleString('ro-RO')
      };
      setSearchHistory(prev => [historyItem, ...prev.slice(0, 9)]); // Keep last 10
      
      toast.success('Definiție găsită!');
    } catch (error) {
      console.error('DEX search error:', error);
      toast.error('Eroare la căutarea în dicționar');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiat în clipboard!');
  };

  const clearResults = () => {
    setSearchWord('');
    setDefinition('');
  };

  const searchFromHistory = (word, language) => {
    setSearchWord(word);
    setActiveLanguage(language);
    // Auto search after setting the word
    setTimeout(() => {
      const form = document.querySelector('#search-form');
      if (form) {
        form.dispatchEvent(new Event('submit', {
          bubbles: true,
          cancelable: true
        }));
      }
    }, 100);
  };

  const romanianSamples = [
    'înțelepciune', 'frumusețe', 'dragoste', 'cunoaștere', 'libertate',
    'fericire', 'adevăr', 'speranță', 'creativitate', 'armonie'
  ];

  const frenchSamples = [
    'sagesse', 'beauté', 'amour', 'connaissance', 'liberté',
    'bonheur', 'vérité', 'espoir', 'créativité', 'harmonie'
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="heading-primary text-3xl font-bold mb-2">
          DEX Român & Francez
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Dicționar explicativ inteligent cu definiții detaliate și exemple
        </p>
      </div>

      {/* Language Toggle */}
      <div className="flex justify-center mb-8">
        <div className="flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1">
          <button
            onClick={() => setActiveLanguage('ro')}
            className={`flex items-center px-6 py-3 rounded-lg transition-all duration-200 ${
              activeLanguage === 'ro'
                ? 'bg-white dark:bg-gray-700 shadow-sm text-orange-600 dark:text-orange-400'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
            }`}
          >
            <Globe className="w-5 h-5 mr-2" />
            Dicționar Român
          </button>
          <button
            onClick={() => setActiveLanguage('fr')}
            className={`flex items-center px-6 py-3 rounded-lg transition-all duration-200 ${
              activeLanguage === 'fr'
                ? 'bg-white dark:bg-gray-700 shadow-sm text-orange-600 dark:text-orange-400'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
            }`}
          >
            <Globe className="w-5 h-5 mr-2" />
            Dictionnaire Français
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Search Section */}
        <div className="lg:col-span-2 space-y-6">
          {/* Search Form */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center mb-4">
              <Book className="w-6 h-6 text-orange-600 dark:text-orange-400 mr-2" />
              <h3 className="heading-secondary text-lg font-semibold">
                {activeLanguage === 'ro' ? 'Caută în română' : 'Rechercher en français'}
              </h3>
            </div>
            
            <form id="search-form" onSubmit={handleSearch} className="space-y-4">
              <div className="relative">
                <input
                  type="text"
                  value={searchWord}
                  onChange={(e) => setSearchWord(e.target.value)}
                  placeholder={
                    activeLanguage === 'ro' 
                      ? 'Introdu cuvântul în română...'
                      : 'Saisissez le mot en français...'
                  }
                  className="w-full pl-12 pr-4 py-4 border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 input-focus transition-all duration-200 text-lg"
                />
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              </div>
              
              <div className="flex items-center space-x-4">
                <button
                  type="submit"
                  disabled={loading || !searchWord.trim()}
                  className="flex-1 bg-gradient-to-r from-orange-500 to-red-600 text-white py-3 px-4 rounded-lg font-medium btn-hover disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      {activeLanguage === 'ro' ? 'Se caută...' : 'Recherche...'}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center">
                      <Search className="w-5 h-5 mr-2" />
                      {activeLanguage === 'ro' ? 'Caută definiția' : 'Chercher la définition'}
                    </div>
                  )}
                </button>
                
                <button
                  type="button"
                  onClick={clearResults}
                  className="p-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 border border-gray-200 dark:border-gray-600 rounded-lg transition-colors duration-200"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            </form>
          </div>

          {/* Definition Result */}
          {definition && (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="heading-secondary text-lg font-semibold">
                  {activeLanguage === 'ro' ? 'Definiție' : 'Définition'}
                </h3>
                <button
                  onClick={() => copyToClipboard(definition)}
                  className="p-2 text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors duration-200"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              
              <div className="prose dark:prose-invert max-w-none">
                <div className={`p-6 rounded-lg border ${
                  activeLanguage === 'ro' 
                    ? 'bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border-orange-200 dark:border-orange-800'
                    : 'bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800'
                }`}>
                  <div className="text-gray-900 dark:text-gray-100 leading-relaxed whitespace-pre-wrap">
                    {definition}
                  </div>
                </div>
              </div>
              
              <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                <span className="font-medium">Cuvânt căutat:</span> {searchWord} ({activeLanguage === 'ro' ? 'română' : 'français'})
              </div>
            </div>
          )}

          {/* Sample Words */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <h3 className="heading-secondary text-lg font-semibold mb-4">
              {activeLanguage === 'ro' ? 'Cuvinte exemple' : 'Mots exemples'}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(activeLanguage === 'ro' ? romanianSamples : frenchSamples).map((word, index) => (
                <button
                  key={index}
                  onClick={() => setSearchWord(word)}
                  className="p-3 text-sm bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-colors duration-200 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100"
                >
                  {word}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Search History */}
          {searchHistory.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <h3 className="heading-secondary text-lg font-semibold mb-4">Istoric căutări</h3>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {searchHistory.map((item, index) => (
                  <button
                    key={index}
                    onClick={() => searchFromHistory(item.word, item.language)}
                    className="w-full text-left p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors duration-200"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {item.word}
                        </span>
                        <span className="ml-2 text-xs bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded">
                          {item.language === 'ro' ? 'RO' : 'FR'}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {item.timestamp.split(' ')[1]}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Info Romanian */}
          {activeLanguage === 'ro' && (
            <div className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-xl p-6 border border-orange-200 dark:border-orange-800">
              <h4 className="font-semibold text-orange-900 dark:text-orange-100 mb-3">
                📚 DEX Român
              </h4>
              <div className="text-sm text-orange-800 dark:text-orange-200 space-y-2">
                <p>• Definiții complete cu categoria gramaticală</p>
                <p>• Exemple de folosire în propoziții</p>
                <p>• Sinonime și cuvinte înrudite</p>
                <p>• Explicații detaliate pentru fiecare sens</p>
              </div>
            </div>
          )}

          {/* Info French */}
          {activeLanguage === 'fr' && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
              <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-3">
                📚 Dictionnaire Français
              </h4>
              <div className="text-sm text-blue-800 dark:text-blue-200 space-y-2">
                <p>• Définitions complètes avec catégorie grammaticale</p>
                <p>• Exemples d'usage dans des phrases</p>
                <p>• Synonymes et mots apparentés</p>
                <p>• Explications détaillées pour chaque sens</p>
              </div>
            </div>
          )}

          {/* Usage Tips */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
            <h4 className="font-semibold text-purple-900 dark:text-purple-100 mb-3">
              💡 Sfaturi
            </h4>
            <div className="text-sm text-purple-800 dark:text-purple-200 space-y-2">
              <p>• Caută cuvinte la forma de bază (infinitiv, singular)</p>
              <p>• Folosește cuvinte exemple pentru inspirație</p>
              <p>• Verifică istoricul pentru căutări recente</p>
              <p>• Copiază definițiile utile în clipboard</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DEXSearch;