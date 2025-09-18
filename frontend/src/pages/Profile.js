import React, { useState, useContext, useEffect } from 'react';
import { User, Edit3, Save, X, Sparkles, History, Settings } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import { AuthContext } from '../App';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Profile = () => {
  const { user } = useContext(AuthContext);
  const [isEditing, setIsEditing] = useState(false);
  const [personalStyle, setPersonalStyle] = useState('');
  const [originalStyle, setOriginalStyle] = useState('');
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setProfile(response.data);
      const style = response.data.personal_style || 'Răspunde într-un mod clar și prietenos, folosind exemple practice când este posibil.';
      setPersonalStyle(style);
      setOriginalStyle(style);
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast.error('Eroare la încărcarea profilului');
    }
  };

  const handleSaveStyle = async () => {
    if (!personalStyle.trim()) {
      toast.error('Stilul personal nu poate fi gol');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API}/profile/style`,
        { personal_style: personalStyle },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setOriginalStyle(personalStyle);
      setIsEditing(false);
      toast.success('Stilul personal a fost actualizat!');
    } catch (error) {
      console.error('Error updating style:', error);
      toast.error('Eroare la actualizarea stilului');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setPersonalStyle(originalStyle);
    setIsEditing(false);
  };

  const stylePresets = [
    {
      name: 'Formal și Academic',
      description: 'Stil formal cu terminologie precisă și structură academică',
      style: 'Răspunde într-un stil formal și academic, folosind terminologie precisă și o structură clară. Oferă explicații detaliate și fundamentate, cu referințe la surse credibile când este posibil.'
    },
    {
      name: 'Prietenos și Conversațional',
      description: 'Ton cald și prietenos, ca o conversație între prieteni',
      style: 'Răspunde într-un ton prietenos și conversațional, ca și cum ai vorbi cu un prieten apropiat. Folosește un limbaj simplu și accesibil, cu exemple din viața de zi cu zi și o abordare caldă și înțelegătoare.'
    },
    {
      name: 'Concis și Direct',
      description: 'Răspunsuri scurte, directe și la obiect',
      style: 'Răspunde în mod concis și direct, mergând drept la subiect. Evită introducerile lungi și concentrează-te pe informațiile esențiale. Folosește fraze scurte și paragrafe compacte.'
    },
    {
      name: 'Motivațional și Inspirațional',
      description: 'Stil pozitiv care încurajează și motivează',
      style: 'Răspunde într-un stil motivațional și inspirațional, încurajând și oferind perspectivă pozitivă. Folosește un ton optimist și încurajator, subliniind posibilitățile și oportunitățile de creștere.'
    },
    {
      name: 'Educativ cu Exemple',
      description: 'Explicații pas-cu-pas cu exemple practice concrete',
      style: 'Răspunde într-un stil educativ, oferind explicații pas-cu-pas cu multe exemple practice și concrete. Folosește analogii și ilustrații pentru a face conceptele mai ușor de înțeles.'
    }
  ];

  const applyPreset = (preset) => {
    setPersonalStyle(preset.style);
    toast.success(`Preset "${preset.name}" aplicat!`);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="heading-primary text-3xl font-bold mb-2">
          Profilul Meu
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Gestionează stilul tău personal și setările contului
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Info */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 sticky top-24">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-white text-2xl font-bold">
                  {user?.username?.charAt(0).toUpperCase()}
                </span>
              </div>
              <h2 className="heading-secondary text-xl font-semibold">
                {user?.username}
              </h2>
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                Membru din {profile?.created_at ? new Date(profile.created_at).toLocaleDateString('ro-RO') : ''}
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <User className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mr-3" />
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">Cont activ</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Toate funcțiile disponibile</p>
                </div>
              </div>

              <div className="flex items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400 mr-3" />
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">Stil personalizat</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {isEditing ? 'În curs de editare' : 'Configurat'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Personal Style Settings */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center">
                <Settings className="w-6 h-6 text-indigo-600 dark:text-indigo-400 mr-2" />
                <h3 className="heading-secondary text-xl font-semibold">Stilul Meu Personal</h3>
              </div>
              
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200"
                >
                  <Edit3 className="w-4 h-4 mr-2" />
                  Editează
                </button>
              ) : (
                <div className="flex space-x-2">
                  <button
                    onClick={handleSaveStyle}
                    disabled={loading}
                    className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors duration-200"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {loading ? 'Se salvează...' : 'Salvează'}
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors duration-200"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Anulează
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Descrie cum vrei să răspundă AI-ul în stilul tău personal:
                </label>
                <textarea
                  value={personalStyle}
                  onChange={(e) => setPersonalStyle(e.target.value)}
                  disabled={!isEditing}
                  placeholder="Descrie stilul în care vrei să primești răspunsurile..."
                  className={`w-full h-32 p-4 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 resize-none transition-all duration-200 ${
                    isEditing 
                      ? 'bg-white dark:bg-gray-900 input-focus' 
                      : 'bg-gray-50 dark:bg-gray-700 cursor-not-allowed'
                  }`}
                />
              </div>

              {isEditing && (
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                  <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                    💡 Sfaturi pentru un stil personal eficient:
                  </h4>
                  <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                    <li>• Specifică tonul dorit (formal/informal, prietenos/profesional)</li>
                    <li>• Menționează lungimea răspunsurilor (scurt/detaliat)</li>
                    <li>• Indică dacă vrei exemple practice sau teoretice</li>
                    <li>• Precizează orice preferințe speciale de formatare</li>
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Style Presets */}
          {isEditing && (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <h3 className="heading-secondary text-lg font-semibold mb-4">
                Stiluri Predefinite
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm">
                Poți folosi unul din aceste stiluri ca punct de plecare:
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stylePresets.map((preset, index) => (
                  <div key={index} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">
                        {preset.name}
                      </h4>
                      <button
                        onClick={() => applyPreset(preset)}
                        className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-medium"
                      >
                        Aplică
                      </button>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {preset.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Preview */}
          {!isEditing && personalStyle && (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <h3 className="heading-secondary text-lg font-semibold mb-4">
                Preview Stil Personal
              </h3>
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-4 border border-indigo-200 dark:border-indigo-800">
                <p className="text-gray-900 dark:text-gray-100 leading-relaxed">
                  {personalStyle}
                </p>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">
                Acest stil va fi folosit când alegi "Stilul meu personal configurat" în întrebările JW.org.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;