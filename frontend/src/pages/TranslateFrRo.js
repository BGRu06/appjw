import React, { useState } from 'react';
import { Upload, Camera, Type, Image as ImageIcon, Loader2, Copy, Volume2 } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TranslateFrRo = () => {
  const [activeTab, setActiveTab] = useState('text');
  const [textInput, setTextInput] = useState('');
  const [translation, setTranslation] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [extractedText, setExtractedText] = useState('');

  const translateText = async (text) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/translate/text`,
        {
          text: text,
          from_lang: 'fr',
          to_lang: 'ro'
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      setTranslation(response.data.translated_text);
      toast.success('Tradus cu succes!');
    } catch (error) {
      console.error('Translation error:', error);
      toast.error('Eroare la traducere');
    } finally {
      setLoading(false);
    }
  };

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    if (!textInput.trim()) {
      toast.error('Te rog introdu textul de tradus');
      return;
    }
    await translateText(textInput);
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Imaginea este prea mare. Mărimea maximă: 10MB');
        return;
      }
      
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const translateImage = async () => {
    if (!selectedImage) {
      toast.error('Te rog selectează o imagine');
      return;
    }

    setLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result.split(',')[1];
        
        const token = localStorage.getItem('token');
        const response = await axios.post(
          `${API}/translate/image`,
          {
            image_base64: base64,
            from_lang: 'fr',
            to_lang: 'ro'
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        
        setExtractedText(response.data.extracted_text);
        setTranslation(response.data.translated_text);
        toast.success('Imaginea a fost procesată cu succes!');
      };
      reader.readAsDataURL(selectedImage);
    } catch (error) {
      console.error('Image translation error:', error);
      toast.error('Eroare la procesarea imaginii');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiat în clipboard!');
  };

  const speakText = (text, lang = 'fr') => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'fr' ? 'fr-FR' : 'ro-RO';
      speechSynthesis.speak(utterance);
    } else {
      toast.error('Speech synthesis nu este suportat');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="heading-primary text-3xl font-bold mb-2">
          Traducere Franceză → Română
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Traduce text francez sau extrage și traduce text din imagini în română
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1 mb-8">
        <button
          onClick={() => setActiveTab('text')}
          className={`flex-1 flex items-center justify-center py-3 px-4 rounded-lg transition-all duration-200 ${
            activeTab === 'text'
              ? 'bg-white dark:bg-gray-700 shadow-sm text-purple-600 dark:text-purple-400'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
          }`}
        >
          <Type className="w-5 h-5 mr-2" />
          Traducere Text
        </button>
        <button
          onClick={() => setActiveTab('image')}
          className={`flex-1 flex items-center justify-center py-3 px-4 rounded-lg transition-all duration-200 ${
            activeTab === 'image'
              ? 'bg-white dark:bg-gray-700 shadow-sm text-purple-600 dark:text-purple-400'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
          }`}
        >
          <Camera className="w-5 h-5 mr-2" />
          Traducere din Imagine
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Section */}
        <div className="space-y-6">
          {activeTab === 'text' ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="heading-secondary text-lg font-semibold">Text în Franceză</h3>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => speakText(textInput, 'fr')}
                    disabled={!textInput}
                    className="p-2 text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 disabled:opacity-50 transition-colors duration-200"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <form onSubmit={handleTextSubmit}>
                <textarea
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Saisissez le texte en français que vous souhaitez traduire en roumain..."
                  className="w-full h-40 p-4 border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 resize-none input-focus transition-all duration-200"
                />
                <button
                  type="submit"
                  disabled={loading || !textInput.trim()}
                  className="mt-4 w-full bg-gradient-to-r from-purple-500 to-pink-600 text-white py-3 px-4 rounded-lg font-medium btn-hover disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      Se traduce...
                    </div>
                  ) : (
                    'Traduce în Română'
                  )}
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <h3 className="heading-secondary text-lg font-semibold mb-4">Upload Imagine</h3>
              
              <div className="upload-area rounded-lg p-8 text-center mb-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="file-input"
                  id="image-upload"
                />
                <label htmlFor="image-upload" className="cursor-pointer">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400 mb-2">
                    Click pentru a selecta o imagine
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500">
                    PNG, JPG, JPEG până la 10MB
                  </p>
                </label>
              </div>

              {imagePreview && (
                <div className="mb-4">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-48 object-cover rounded-lg border border-gray-200 dark:border-gray-600"
                  />
                </div>
              )}

              {extractedText && (
                <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-600">
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Text extras din imagine:
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {extractedText}
                  </p>
                </div>
              )}

              <button
                onClick={translateImage}
                disabled={loading || !selectedImage}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-600 text-white py-3 px-4 rounded-lg font-medium btn-hover disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Se procesează...
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <ImageIcon className="w-5 h-5 mr-2" />
                    Extrage și Traduce
                  </div>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Output Section */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="heading-secondary text-lg font-semibold">Traducere în Română</h3>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => speakText(translation, 'ro')}
                disabled={!translation}
                className="p-2 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 disabled:opacity-50 transition-colors duration-200"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => copyToClipboard(translation)}
                disabled={!translation}
                className="p-2 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 disabled:opacity-50 transition-colors duration-200"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {loading ? (
            <div className="h-40 flex items-center justify-center">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-purple-600 mx-auto mb-2" />
                <p className="text-gray-500 dark:text-gray-400">Se traduce...</p>
              </div>
            </div>
          ) : translation ? (
            <div className="h-40 p-4 border border-gray-200 dark:border-gray-600 rounded-lg bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 overflow-y-auto">
              <p className="text-gray-900 dark:text-gray-100 leading-relaxed">
                {translation}
              </p>
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900">
              <p className="text-gray-500 dark:text-gray-400 text-center">
                Traducerea va apărea aici...
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tips */}
      <div className="mt-8 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
        <h4 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">💡 Conseils</h4>
        <ul className="text-sm text-purple-800 dark:text-purple-200 space-y-1">
          <li>• Pour de meilleurs résultats, utilisez des phrases complètes</li>
          <li>• Les images avec un texte clair et un bon contraste se traduisent plus précisément</li>
          <li>• Vous pouvez écouter la prononciation en appuyant sur le bouton audio</li>
        </ul>
      </div>
    </div>
  );
};

export default TranslateFrRo;