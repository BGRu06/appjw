import React, { useState } from 'react';
import { MessageCircleQuestion, Send, Loader2, Copy, RefreshCcw, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const JWQuestions = () => {
  const [question, setQuestion] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [showStyleSelector, setShowStyleSelector] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState('');
  const [styleOptions] = useState([
    'Formal și detaliat cu referințe biblice',
    'Informal și prietenos',
    'Scurt și la obiect',
    'Cu exemple practice din viața de zi cu zi',
    'Stilul meu personal configurat'
  ]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question.trim()) {
      toast.error('Te rog introdu o întrebare');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const requestData = {
        question: question,
        response_style: selectedStyle || null
      };

      const response = await axios.post(
        `${API}/jw/question`,
        requestData,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.needs_style) {
        setShowStyleSelector(true);
        toast.info('Te rog alege stilul de răspuns');
      } else {
        setResponse(response.data.response);
        setShowStyleSelector(false);
        toast.success('Răspuns generat cu succes!');
      }
    } catch (error) {
      console.error('JW question error:', error);
      toast.error('Eroare la procesarea întrebării');
    } finally {
      setLoading(false);
    }
  };

  const handleStyleSubmit = async (style) => {
    setSelectedStyle(style);
    setShowStyleSelector(false);
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const requestData = {
        question: question,
        response_style: style
      };

      const response = await axios.post(
        `${API}/jw/question`,
        requestData,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setResponse(response.data.response);
      toast.success('Răspuns generat în stilul ales!');
    } catch (error) {
      console.error('JW question error:', error);
      toast.error('Eroare la procesarea întrebării');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiat în clipboard!');
  };

  const resetForm = () => {
    setQuestion('');
    setResponse('');
    setSelectedStyle('');
    setShowStyleSelector(false);
  };

  const sampleQuestions = [
    'Ce spune Biblia despre dragostea aproapelui?',
    'Cum pot să-mi îmbunătățesc rugăciunea personală?',
    'Care este scopul vieții conform învățăturilor biblice?',
    'Cum pot să găsesc pacea în vremuri dificile?',
    'Ce înseamnă să fii un creștin adevărat?'
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="heading-primary text-3xl font-bold mb-2">
          Întrebări despre JW.org
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Pune întrebări și primește răspunsuri personalizate bazate pe conținutul JW.org
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Question Input */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center mb-4">
              <MessageCircleQuestion className="w-6 h-6 text-green-600 dark:text-green-400 mr-2" />
              <h3 className="heading-secondary text-lg font-semibold">Întreabă ceva</h3>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ce întrebare ai despre învățăturile biblice sau subiectele de pe JW.org?"
                className="w-full h-32 p-4 border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 resize-none input-focus transition-all duration-200"
              />
              
              <div className="flex items-center space-x-4">
                <button
                  type="submit"
                  disabled={loading || !question.trim()}
                  className="flex-1 bg-gradient-to-r from-green-500 to-teal-600 text-white py-3 px-4 rounded-lg font-medium btn-hover disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      Se procesează...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center">
                      <Send className="w-5 h-5 mr-2" />
                      Trimite întrebarea
                    </div>
                  )}
                </button>
                
                <button
                  type="button"
                  onClick={resetForm}
                  className="p-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 border border-gray-200 dark:border-gray-600 rounded-lg transition-colors duration-200"
                >
                  <RefreshCcw className="w-5 h-5" />
                </button>
              </div>
            </form>
          </div>

          {/* Style Selector Modal */}
          {showStyleSelector && (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center mb-4">
                <Sparkles className="w-6 h-6 text-purple-600 dark:text-purple-400 mr-2" />
                <h3 className="heading-secondary text-lg font-semibold">Alege stilul de răspuns</h3>
              </div>
              
              <div className="space-y-3">
                {styleOptions.map((style, index) => (
                  <button
                    key={index}
                    onClick={() => handleStyleSubmit(style)}
                    className="w-full text-left p-4 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
                  >
                    <div className="flex items-center">
                      <div className="w-3 h-3 bg-gradient-to-r from-green-500 to-teal-600 rounded-full mr-3"></div>
                      <span className="text-gray-700 dark:text-gray-300">{style}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Response */}
          {response && (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="heading-secondary text-lg font-semibold">Răspuns</h3>
                <button
                  onClick={() => copyToClipboard(response)}
                  className="p-2 text-gray-400 hover:text-green-600 dark:hover:text-green-400 transition-colors duration-200"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              
              <div className="prose dark:prose-invert max-w-none">
                <div className="p-4 bg-gradient-to-br from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20 rounded-lg border border-green-200 dark:border-green-800">
                  <p className="text-gray-900 dark:text-gray-100 leading-relaxed whitespace-pre-wrap">
                    {response}
                  </p>
                </div>
              </div>
              
              {selectedStyle && (
                <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                  <span className="font-medium">Stil folosit:</span> {selectedStyle}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Sample Questions */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <h3 className="heading-secondary text-lg font-semibold mb-4">Întrebări exemple</h3>
            <div className="space-y-3">
              {sampleQuestions.map((sample, index) => (
                <button
                  key={index}
                  onClick={() => setQuestion(sample)}
                  className="w-full text-left p-3 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors duration-200"
                >
                  "{sample}"
                </button>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="bg-gradient-to-br from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20 rounded-xl p-6 border border-green-200 dark:border-green-800">
            <h4 className="font-semibold text-green-900 dark:text-green-100 mb-3">
              📖 Despre această funcție
            </h4>
            <div className="text-sm text-green-800 dark:text-green-200 space-y-2">
              <p>• Răspunsurile se bazează pe conținutul actualizat de pe JW.org</p>
              <p>• Poți alege stilul de răspuns pentru fiecare întrebare</p>
              <p>• Folosește Gemini AI pentru răspunsuri personalizate</p>
              <p>• Toate întrebările sunt salvate în istoric</p>
            </div>
          </div>

          {/* Style Tips */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
            <h4 className="font-semibold text-purple-900 dark:text-purple-100 mb-3">
              ✨ Stiluri disponibile
            </h4>
            <div className="text-sm text-purple-800 dark:text-purple-200 space-y-2">
              <p><strong>Formal:</strong> Cu referințe biblice și detalii</p>
              <p><strong>Informal:</strong> Ton prietenos și relaxat</p>
              <p><strong>Scurt:</strong> Răspunsuri concise și directe</p>
              <p><strong>Practic:</strong> Cu exemple din viața reală</p>
              <p><strong>Personal:</strong> Folosește stilul tău configurat</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JWQuestions;