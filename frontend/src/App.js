import { useState, useEffect, useRef } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useNavigate, Link, Navigate } from "react-router-dom";
import axios from "axios";
import { Sparkles, Upload, Camera, Shirt, MessageCircle, Search, Heart, Wand2, ChevronRight, Star, ArrowRight, X, Send, Image, RefreshCw, ShoppingBag, Trash2, Plus, Menu, User, LogIn, LogOut, Eye, EyeOff, ExternalLink, Check, AlertCircle } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const useAuth = () => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('stylo_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const savedToken = localStorage.getItem('stylo_token');
      if (savedToken) {
        try {
          const response = await axios.get(`${API}/auth/me`, {
            headers: { Authorization: `Bearer ${savedToken}` }
          });
          setUser(response.data);
          setToken(savedToken);
        } catch (err) {
          localStorage.removeItem('stylo_token');
          setToken(null);
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  const login = async (email, password) => {
    const response = await axios.post(`${API}/auth/login`, { email, password });
    const { access_token, user: userData } = response.data;
    localStorage.setItem('stylo_token', access_token);
    setToken(access_token);
    setUser(userData);
    return userData;
  };

  const signup = async (email, password, name) => {
    const response = await axios.post(`${API}/auth/signup`, { email, password, name });
    const { access_token, user: userData } = response.data;
    localStorage.setItem('stylo_token', access_token);
    setToken(access_token);
    setUser(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('stylo_token');
    setToken(null);
    setUser(null);
  };

  return { user, token, loading, login, signup, logout };
};

// =====================
// AUTH PAGES
// =====================

const AuthPage = ({ onLogin, onSignup }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await onLogin(email, password);
      } else {
        await onSignup(email, password, name);
      }
      navigate('/app');
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-header">
          <Link to="/" className="auth-logo">
            <Sparkles className="w-8 h-8" />
            <span>Stylo AI</span>
          </Link>
          <h1>{isLogin ? 'Welcome Back' : 'Create Account'}</h1>
          <p>{isLogin ? 'Sign in to continue styling' : 'Start your style journey'}</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && (
            <div className="auth-error">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          {!isLogin && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                required={!isLogin}
                data-testid="name-input"
              />
            </div>
          )}

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              data-testid="email-input"
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="password-input">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                data-testid="password-input"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button type="submit" className="primary-btn full-width" disabled={loading} data-testid="auth-submit-btn">
            {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>

        <div className="auth-switch">
          <span>{isLogin ? "Don't have an account?" : "Already have an account?"}</span>
          <button onClick={() => { setIsLogin(!isLogin); setError(''); }} data-testid="auth-switch-btn">
            {isLogin ? 'Sign Up' : 'Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
};

// =====================
// LANDING PAGE
// =====================

const LandingPage = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const features = [
    {
      icon: <Camera className="w-8 h-8" />,
      title: "Virtual Try-On",
      description: "Upload your photo and see yourself in any outfit instantly with AI-powered try-on technology."
    },
    {
      icon: <Shirt className="w-8 h-8" />,
      title: "Smart Wardrobe",
      description: "AI analyzes your clothes, understands what they are, and suggests perfect outfit combinations."
    },
    {
      icon: <MessageCircle className="w-8 h-8" />,
      title: "Personal Stylist Chat",
      description: "Chat with your AI stylist for personalized fashion advice based on your wardrobe."
    },
    {
      icon: <Star className="w-8 h-8" />,
      title: "Steal the Look",
      description: "Upload celebrity or inspiration photos and recreate the look on yourself."
    },
    {
      icon: <Search className="w-8 h-8" />,
      title: "Find Similar Products",
      description: "Like an outfit? Find similar products to buy from across the web instantly."
    },
    {
      icon: <Wand2 className="w-8 h-8" />,
      title: "AI Outfit Combos",
      description: "Tell AI where you're going and it creates outfit combinations from your wardrobe you never thought of."
    }
  ];

  const testimonials = [
    { name: "Sarah M.", text: "Stylo AI completely transformed how I shop! The wardrobe feature is amazing.", rating: 5 },
    { name: "James L.", text: "The AI stylist understands my style better than I do. Game changer!", rating: 5 },
    { name: "Emma K.", text: "I love how it suggests outfits from my own closet. So practical!", rating: 5 }
  ];

  return (
    <div className="landing-page">
      <nav className="landing-nav">
        <div className="nav-container">
          <div className="nav-logo">
            <Sparkles className="logo-icon" />
            <span>Stylo AI</span>
          </div>
          <div className={`nav-links ${isMenuOpen ? 'open' : ''}`}>
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#testimonials">Reviews</a>
            {user ? (
              <>
                <span className="nav-user">Hi, {user.name}</span>
                <button className="nav-cta" onClick={() => navigate('/app')} data-testid="go-to-app-btn">
                  Open App <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button className="nav-cta" onClick={() => navigate('/auth')} data-testid="get-started-btn">
                Get Started <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
          <button className="mobile-menu" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            <Menu />
          </button>
        </div>
      </nav>

      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">
            <Sparkles className="w-4 h-4" />
            AI-Powered Fashion Assistant
          </div>
          <h1>Your Personal <span className="gradient-text">AI Stylist</span></h1>
          <p className="hero-subtitle">
            Transform your wardrobe with smart outfit suggestions, virtual try-ons, 
            and personalized styling. Discover combinations you never thought of.
          </p>
          <div className="hero-cta">
            <button className="primary-btn" onClick={() => navigate(user ? '/app' : '/auth')} data-testid="start-styling-btn">
              {user ? 'Open Stylo AI' : 'Start Styling Now'}
              <Wand2 className="w-5 h-5" />
            </button>
            <button className="secondary-btn" onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}>
              Learn More
            </button>
          </div>
          <div className="hero-stats">
            <div className="stat"><span className="stat-number">10K+</span><span className="stat-label">Happy Users</span></div>
            <div className="stat"><span className="stat-number">50K+</span><span className="stat-label">Outfits Created</span></div>
            <div className="stat"><span className="stat-number">4.9</span><span className="stat-label">User Rating</span></div>
          </div>
        </div>
        <div className="hero-image">
          <div className="hero-image-container">
            <img src="https://images.unsplash.com/photo-1551232864-3f0890e580d9?w=600&q=80" alt="Fashion styling" className="hero-img" />
            <div className="floating-card card-1"><Shirt className="w-5 h-5" /><span>AI Analyzed</span></div>
            <div className="floating-card card-2"><Heart className="w-5 h-5" /><span>Perfect Match</span></div>
          </div>
        </div>
      </section>

      <section id="features" className="features-section">
        <div className="section-header">
          <span className="section-badge">Features</span>
          <h2>Everything You Need for Perfect Style</h2>
          <p>Discover how Stylo AI transforms your fashion journey</p>
        </div>
        <div className="features-grid">
          {features.map((feature, index) => (
            <div key={index} className="feature-card" data-testid={`feature-card-${index}`}>
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="how-it-works-section">
        <div className="section-header">
          <span className="section-badge">How It Works</span>
          <h2>Style Yourself in 3 Simple Steps</h2>
        </div>
        <div className="steps-container">
          <div className="step">
            <div className="step-number">1</div>
            <div className="step-image"><img src="https://images.unsplash.com/photo-1611042553484-d61f84d22784?w=400&q=80" alt="Upload" /></div>
            <h3>Build Your Wardrobe</h3>
            <p>Add photos of your clothes and let AI analyze them</p>
          </div>
          <div className="step-arrow"><ChevronRight className="w-8 h-8" /></div>
          <div className="step">
            <div className="step-number">2</div>
            <div className="step-image"><img src="https://images.unsplash.com/photo-1630420897833-1d453402f4a1?w=400&q=80" alt="Style" /></div>
            <h3>Tell AI Your Plans</h3>
            <p>Say where you're going and get outfit suggestions</p>
          </div>
          <div className="step-arrow"><ChevronRight className="w-8 h-8" /></div>
          <div className="step">
            <div className="step-number">3</div>
            <div className="step-image"><img src="https://images.unsplash.com/photo-1562572159-4efc207f5aff?w=400&q=80" alt="Result" /></div>
            <h3>Try On & Style</h3>
            <p>Virtual try-on and refine until perfect</p>
          </div>
        </div>
      </section>

      <section id="testimonials" className="testimonials-section">
        <div className="section-header">
          <span className="section-badge">Reviews</span>
          <h2>Loved by Fashion Enthusiasts</h2>
        </div>
        <div className="testimonials-grid">
          {testimonials.map((testimonial, index) => (
            <div key={index} className="testimonial-card">
              <div className="stars">{[...Array(testimonial.rating)].map((_, i) => (<Star key={i} className="w-5 h-5 filled" />))}</div>
              <p>"{testimonial.text}"</p>
              <span className="author">— {testimonial.name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-content">
          <h2>Ready to Transform Your Style?</h2>
          <p>Join thousands of users who have discovered their perfect look with Stylo AI</p>
          <button className="primary-btn large" onClick={() => navigate(user ? '/app' : '/auth')} data-testid="cta-start-btn">
            {user ? 'Open Stylo AI' : 'Start Your Style Journey'}
            <Sparkles className="w-5 h-5" />
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-logo"><Sparkles className="logo-icon" /><span>Stylo AI</span></div>
          <p>Your AI-powered fashion assistant for perfect styling.</p>
          <div className="footer-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#testimonials">Reviews</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

// =====================
// MAIN APP PAGE
// =====================

const MainApp = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('wardrobe');
  const [userImage, setUserImage] = useState(null);
  const [userImagePreview, setUserImagePreview] = useState(null);
  const [garmentImage, setGarmentImage] = useState(null);
  const [garmentImagePreview, setGarmentImagePreview] = useState(null);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  
  // Form states
  const [occasion, setOccasion] = useState('');
  const [stylePrompt, setStylePrompt] = useState('');
  const [garmentType, setGarmentType] = useState('top');
  
  // Chat states
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  
  // Wardrobe states
  const [wardrobeItems, setWardrobeItems] = useState([]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('top');
  const [newItemColor, setNewItemColor] = useState('');
  const [outfitSuggestions, setOutfitSuggestions] = useState(null);
  const [selectedOutfit, setSelectedOutfit] = useState(null);
  
  // Find similar states
  const [similarProducts, setSimilarProducts] = useState(null);
  const [searchImage, setSearchImage] = useState(null);
  const [searchImagePreview, setSearchImagePreview] = useState(null);

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const garmentInputRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    fetchWardrobe();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleImageUpload = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result.split(',')[1];
        if (type === 'user') {
          setUserImage(base64);
          setUserImagePreview(reader.result);
        } else if (type === 'search') {
          setSearchImage(base64);
          setSearchImagePreview(reader.result);
        } else {
          setGarmentImage(base64);
          setGarmentImagePreview(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const fetchWardrobe = async () => {
    try {
      const response = await axios.get(`${API}/wardrobe`);
      setWardrobeItems(response.data);
    } catch (err) {
      console.error('Wardrobe fetch error:', err);
    }
  };

  const addWardrobeItem = async () => {
    if (!garmentImage || !newItemName) {
      setError('Please provide item name and image');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('AI is analyzing your clothing item...');

    try {
      const response = await axios.post(`${API}/wardrobe/add`, {
        name: newItemName,
        category: newItemCategory,
        image: garmentImage,
        color: newItemColor
      });
      
      fetchWardrobe();
      setNewItemName('');
      setNewItemColor('');
      setGarmentImage(null);
      setGarmentImagePreview(null);
      setSuccessMessage('Item added! AI has analyzed it.');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error('Add wardrobe error:', err);
      setError('Failed to add item to wardrobe');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const deleteWardrobeItem = async (itemId) => {
    try {
      await axios.delete(`${API}/wardrobe/${itemId}`);
      fetchWardrobe();
    } catch (err) {
      console.error('Delete wardrobe error:', err);
    }
  };

  const getOutfitSuggestions = async () => {
    if (!occasion) {
      setError('Please tell me where you\'re going or what occasion');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('AI is creating outfit combinations from your wardrobe...');

    try {
      const response = await axios.post(`${API}/wardrobe/style`, {
        occasion: occasion,
        mood: stylePrompt || 'stylish',
        specific_request: stylePrompt
      });
      
      setOutfitSuggestions(response.data);
    } catch (err) {
      console.error('Outfit suggestions error:', err);
      setError('Failed to generate outfit suggestions');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const tryOnOutfit = async (outfit) => {
    if (!userImage) {
      setError('Please upload your photo first');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Creating your look with selected items...');

    try {
      const itemIds = outfit.item_ids || outfit.items_description?.map(i => i.id) || [];
      const response = await axios.post(`${API}/tryon/wardrobe-outfit`, {
        user_image: userImage,
        item_ids: itemIds,
        prompt: `Style for ${occasion}: ${outfit.styling_tips}`
      });
      
      setGeneratedImage(response.data.generated_image);
      setSelectedOutfit(outfit);
    } catch (err) {
      console.error('Try-on error:', err);
      setError('Failed to generate try-on. Please try again.');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const generateTryOn = async () => {
    if (!userImage) {
      setError('Please upload your photo first');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Creating your perfect outfit...');
    setError(null);

    try {
      const response = await axios.post(`${API}/tryon/generate`, {
        user_image: userImage,
        prompt: stylePrompt || 'Create a stylish outfit',
        occasion: occasion,
        style_preferences: stylePrompt
      });

      setGeneratedImage(response.data.generated_image);
    } catch (err) {
      console.error('Try-on error:', err);
      setError(err.response?.data?.detail || 'Failed to generate outfit');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const generateGarmentTryOn = async () => {
    if (!userImage || !garmentImage) {
      setError('Please upload both your photo and the garment image');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Fitting the garment...');

    try {
      const response = await axios.post(`${API}/tryon/garment`, {
        user_image: userImage,
        garment_image: garmentImage,
        prompt: stylePrompt || 'Try on this garment naturally',
        garment_type: garmentType
      });

      setGeneratedImage(response.data.generated_image);
    } catch (err) {
      console.error('Garment try-on error:', err);
      setError(err.response?.data?.detail || 'Failed to try on garment');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const stealTheLook = async () => {
    if (!userImage || !garmentImage) {
      setError('Please upload both your photo and inspiration image');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Recreating the look on you...');

    try {
      const response = await axios.post(`${API}/steal-look`, {
        user_image: userImage,
        celebrity_image: garmentImage,
        budget: stylePrompt || 'any'
      });

      setGeneratedImage(response.data.generated_image);
    } catch (err) {
      console.error('Steal look error:', err);
      setError(err.response?.data?.detail || 'Failed to steal the look');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const findSimilarProducts = async () => {
    if (!searchImage && !generatedImage) {
      setError('Please upload an image or generate an outfit first');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Searching for similar products...');

    try {
      const imageToSearch = searchImage || (generatedImage ? generatedImage.split(',')[1] : null);
      const response = await axios.post(`${API}/products/find-similar`, {
        image: imageToSearch,
        item_description: stylePrompt
      });

      setSimilarProducts(response.data);
      setActiveTab('similar');
    } catch (err) {
      console.error('Find similar error:', err);
      setError('Failed to find similar products');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim()) return;

    const newMessage = { role: 'user', content: chatInput };
    setChatMessages(prev => [...prev, newMessage]);
    setChatInput('');
    setIsLoading(true);

    try {
      const response = await axios.post(`${API}/stylist/chat`, {
        messages: [...chatMessages, newMessage],
        occasion: occasion
      });

      setChatMessages(prev => [...prev, { role: 'assistant', content: response.data.response }]);
    } catch (err) {
      console.error('Chat error:', err);
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I had trouble processing that. Please try again.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearAll = () => {
    setUserImage(null);
    setUserImagePreview(null);
    setGarmentImage(null);
    setGarmentImagePreview(null);
    setGeneratedImage(null);
    setError(null);
    setStylePrompt('');
    setOccasion('');
    setOutfitSuggestions(null);
    setSelectedOutfit(null);
  };

  const tabs = [
    { id: 'wardrobe', label: 'My Wardrobe', icon: <ShoppingBag className="w-5 h-5" /> },
    { id: 'tryon', label: 'Try On', icon: <Camera className="w-5 h-5" /> },
    { id: 'garment', label: 'Garment', icon: <Shirt className="w-5 h-5" /> },
    { id: 'steal', label: 'Steal Look', icon: <Star className="w-5 h-5" /> },
    { id: 'similar', label: 'Find Similar', icon: <Search className="w-5 h-5" /> },
    { id: 'chat', label: 'Stylist', icon: <MessageCircle className="w-5 h-5" /> },
  ];

  const occasions = ['Park', 'Office', 'Date Night', 'Party', 'Casual Outing', 'Beach', 'Wedding', 'Interview', 'Gym', 'Brunch', 'Shopping', 'Travel'];

  return (
    <div className="main-app" data-testid="main-app">
      <header className="app-header">
        <Link to="/" className="app-logo">
          <Sparkles className="w-6 h-6" />
          <span>Stylo AI</span>
        </Link>
        <nav className="app-nav">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              data-testid={`tab-${tab.id}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
        <div className="app-user">
          {user && <span className="user-name">{user.name}</span>}
          <button onClick={onLogout} className="logout-btn" data-testid="logout-btn">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="app-main">
        {error && (
          <div className="error-banner" data-testid="error-banner">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
            <button onClick={() => setError(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        {successMessage && (
          <div className="success-banner">
            <Check className="w-5 h-5" />
            <span>{successMessage}</span>
          </div>
        )}

        {isLoading && (
          <div className="loading-overlay" data-testid="loading-overlay">
            <div className="loading-content">
              <div className="loading-spinner"></div>
              <p>{loadingMessage || 'Processing...'}</p>
            </div>
          </div>
        )}

        {/* WARDROBE TAB */}
        {activeTab === 'wardrobe' && (
          <div className="tab-content wardrobe-tab" data-testid="wardrobe-tab">
            <div className="content-header">
              <h2>My Wardrobe</h2>
              <p>Add your clothes and let AI help you create perfect outfits</p>
            </div>

            {/* Add New Item */}
            <div className="add-item-section">
              <h3>Add New Item</h3>
              <div className="add-item-form">
                <div 
                  className={`upload-box small ${garmentImagePreview ? 'has-image' : ''}`}
                  onClick={() => garmentInputRef.current?.click()}
                >
                  {garmentImagePreview ? (
                    <img src={garmentImagePreview} alt="New item" />
                  ) : (
                    <>
                      <Plus className="w-8 h-8" />
                      <span>Add Photo</span>
                    </>
                  )}
                  <input ref={garmentInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'garment')} hidden />
                </div>
                <div className="item-details">
                  <input type="text" value={newItemName} onChange={(e) => setNewItemName(e.target.value)} placeholder="Item name (e.g., Blue Denim Jacket)" data-testid="item-name-input" />
                  <select value={newItemCategory} onChange={(e) => setNewItemCategory(e.target.value)} data-testid="item-category-select">
                    <option value="top">Top / Shirt</option>
                    <option value="bottom">Bottom / Pants</option>
                    <option value="dress">Dress</option>
                    <option value="outerwear">Jacket / Outerwear</option>
                    <option value="shoes">Shoes</option>
                    <option value="accessory">Accessory</option>
                  </select>
                  <input type="text" value={newItemColor} onChange={(e) => setNewItemColor(e.target.value)} placeholder="Color (optional - AI will detect)" />
                  <button className="primary-btn" onClick={addWardrobeItem} data-testid="add-item-btn">
                    <Plus className="w-4 h-4" /> Add to Wardrobe
                  </button>
                </div>
              </div>
              <p className="hint-text">AI will analyze your item and understand what it is, even if you mislabel it!</p>
            </div>

            {/* Wardrobe Items */}
            <div className="wardrobe-items">
              <h3>My Items ({wardrobeItems.length})</h3>
              {wardrobeItems.length === 0 ? (
                <div className="empty-wardrobe">
                  <ShoppingBag className="w-16 h-16" />
                  <p>Your wardrobe is empty. Start adding items!</p>
                </div>
              ) : (
                <div className="items-grid">
                  {wardrobeItems.map(item => (
                    <div key={item.id} className="wardrobe-item" data-testid={`wardrobe-item-${item.id}`}>
                      <img src={`data:image/png;base64,${item.image}`} alt={item.name} />
                      <div className="item-info">
                        <span className="item-name">{item.name}</span>
                        <span className="item-category">{item.ai_analysis?.actual_category || item.category}</span>
                        {item.ai_analysis && (
                          <div className="ai-badge">
                            <Sparkles className="w-3 h-3" />
                            <span>{item.ai_analysis.actual_color} • {item.ai_analysis.style}</span>
                          </div>
                        )}
                      </div>
                      <button className="delete-btn" onClick={() => deleteWardrobeItem(item.id)}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Get Outfit Suggestions */}
            {wardrobeItems.length > 0 && (
              <div className="outfit-generator">
                <h3>Get AI Outfit Suggestions</h3>
                <p>Tell me where you're going and I'll create outfit combinations from your wardrobe</p>
                
                <div className="occasion-selector">
                  <label>Where are you going?</label>
                  <div className="occasion-tags">
                    {occasions.map(occ => (
                      <button key={occ} className={`tag ${occasion === occ ? 'selected' : ''}`} onClick={() => setOccasion(occ)}>
                        {occ}
                      </button>
                    ))}
                  </div>
                  <input type="text" value={stylePrompt} onChange={(e) => setStylePrompt(e.target.value)} placeholder="Or type something specific (e.g., 'casual but stylish for meeting friends')" />
                </div>

                <button className="primary-btn" onClick={getOutfitSuggestions} disabled={!occasion} data-testid="get-suggestions-btn">
                  <Wand2 className="w-5 h-5" /> Get Outfit Ideas
                </button>

                {/* Outfit Suggestions Results */}
                {outfitSuggestions && (
                  <div className="outfit-suggestions">
                    <h4>Outfit Suggestions for "{occasion}"</h4>
                    
                    {outfitSuggestions.outfits?.length > 0 ? (
                      <div className="suggestions-grid">
                        {outfitSuggestions.outfits.map((outfit, index) => (
                          <div key={index} className="outfit-card">
                            <h5>{outfit.outfit_name}</h5>
                            <div className="outfit-items">
                              {outfit.items_description?.map((item, i) => (
                                <div key={i} className="outfit-item-pill">
                                  <span>{item.name}</span>
                                  <small>{item.role}</small>
                                </div>
                              ))}
                            </div>
                            <p className="styling-tips">{outfit.styling_tips}</p>
                            <p className="why-works"><strong>Why it works:</strong> {outfit.why_it_works}</p>
                            {outfit.confidence && <span className={`confidence-badge ${outfit.confidence}`}>{outfit.confidence} confidence</span>}
                            <button className="secondary-btn" onClick={() => tryOnOutfit(outfit)}>
                              <Camera className="w-4 h-4" /> Try On This Outfit
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="no-outfits">
                        <p>{outfitSuggestions.general_advice || "I couldn't create a perfect outfit, but here's what I suggest..."}</p>
                      </div>
                    )}

                    {outfitSuggestions.missing_pieces?.length > 0 && (
                      <div className="missing-pieces">
                        <h5>To improve your options, consider adding:</h5>
                        <ul>
                          {outfitSuggestions.missing_pieces.map((piece, i) => (
                            <li key={i}>{piece}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {outfitSuggestions.general_advice && (
                      <div className="general-advice">
                        <h5>Styling Advice:</h5>
                        <p>{outfitSuggestions.general_advice}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Try On Section */}
                {outfitSuggestions && (
                  <div className="tryon-from-wardrobe">
                    <h4>Try On Your Outfit</h4>
                    <div className="tryon-grid">
                      <div className="upload-section">
                        <div 
                          className={`upload-box ${userImagePreview ? 'has-image' : ''}`}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {userImagePreview ? (
                            <img src={userImagePreview} alt="Your photo" />
                          ) : (
                            <>
                              <Upload className="w-12 h-12" />
                              <span>Upload Your Photo</span>
                            </>
                          )}
                          <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'user')} hidden />
                        </div>
                      </div>
                      <div className="result-section">
                        <div className="result-box">
                          {generatedImage ? (
                            <>
                              <img src={generatedImage} alt="Generated outfit" />
                              <div className="result-actions">
                                <button className="secondary-btn" onClick={() => selectedOutfit && tryOnOutfit(selectedOutfit)}>
                                  <RefreshCw className="w-4 h-4" /> Regenerate
                                </button>
                                <button className="secondary-btn" onClick={findSimilarProducts}>
                                  <Search className="w-4 h-4" /> Find Similar
                                </button>
                              </div>
                            </>
                          ) : (
                            <div className="placeholder">
                              <Image className="w-16 h-16" />
                              <span>Select an outfit and upload your photo to try it on</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TRY ON TAB */}
        {activeTab === 'tryon' && (
          <div className="tab-content tryon-tab" data-testid="tryon-tab">
            <div className="content-header">
              <h2>Virtual Try-On</h2>
              <p>Upload your photo and describe the outfit you want</p>
            </div>

            <div className="tryon-grid">
              <div className="upload-section">
                <div 
                  className={`upload-box ${userImagePreview ? 'has-image' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {userImagePreview ? (
                    <img src={userImagePreview} alt="Your photo" />
                  ) : (
                    <>
                      <Upload className="w-12 h-12" />
                      <span>Upload Your Photo</span>
                    </>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'user')} hidden />
                </div>

                <div className="form-group">
                  <label>What's the Occasion?</label>
                  <div className="occasion-tags">
                    {occasions.map(occ => (
                      <button key={occ} className={`tag ${occasion === occ ? 'selected' : ''}`} onClick={() => setOccasion(occ)}>
                        {occ}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label>Describe Your Desired Style</label>
                  <textarea value={stylePrompt} onChange={(e) => setStylePrompt(e.target.value)} placeholder="E.g., 'Elegant black dress with gold accessories'" rows={3} />
                </div>

                <div className="action-buttons">
                  <button className="primary-btn" onClick={generateTryOn} disabled={isLoading}>
                    <Wand2 className="w-5 h-5" /> Generate Outfit
                  </button>
                  <button className="secondary-btn" onClick={clearAll}>
                    <RefreshCw className="w-5 h-5" /> Clear
                  </button>
                </div>
              </div>

              <div className="result-section">
                <h3>Your New Look</h3>
                <div className="result-box">
                  {generatedImage ? (
                    <>
                      <img src={generatedImage} alt="Generated outfit" />
                      <div className="result-actions">
                        <button className="secondary-btn" onClick={generateTryOn}>
                          <RefreshCw className="w-4 h-4" /> Regenerate
                        </button>
                        <button className="secondary-btn" onClick={findSimilarProducts}>
                          <Search className="w-4 h-4" /> Find Similar
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="placeholder">
                      <Image className="w-16 h-16" />
                      <span>Your styled look will appear here</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GARMENT TAB */}
        {activeTab === 'garment' && (
          <div className="tab-content garment-tab" data-testid="garment-tab">
            <div className="content-header">
              <h2>Try On Specific Garment</h2>
              <p>Upload your photo and a garment to see how it looks on you</p>
            </div>

            <div className="tryon-grid three-col">
              <div className="upload-section">
                <h3>Your Photo</h3>
                <div className={`upload-box ${userImagePreview ? 'has-image' : ''}`} onClick={() => fileInputRef.current?.click()}>
                  {userImagePreview ? <img src={userImagePreview} alt="Your photo" /> : <><User className="w-12 h-12" /><span>Upload Your Photo</span></>}
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'user')} hidden />
                </div>
              </div>

              <div className="upload-section">
                <h3>Garment Image</h3>
                <div className={`upload-box ${garmentImagePreview ? 'has-image' : ''}`} onClick={() => garmentInputRef.current?.click()}>
                  {garmentImagePreview ? <img src={garmentImagePreview} alt="Garment" /> : <><Shirt className="w-12 h-12" /><span>Upload Garment</span></>}
                  <input ref={garmentInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'garment')} hidden />
                </div>
                <div className="form-group">
                  <select value={garmentType} onChange={(e) => setGarmentType(e.target.value)}>
                    <option value="top">Top / Shirt</option>
                    <option value="bottom">Bottom / Pants</option>
                    <option value="dress">Dress</option>
                    <option value="jacket">Jacket</option>
                    <option value="shoes">Shoes</option>
                  </select>
                </div>
              </div>

              <div className="result-section">
                <h3>Result</h3>
                <div className="result-box">
                  {generatedImage ? <img src={generatedImage} alt="Try-on result" /> : <div className="placeholder"><Image className="w-16 h-16" /><span>Result here</span></div>}
                </div>
              </div>
            </div>

            <div className="action-buttons centered">
              <button className="primary-btn" onClick={generateGarmentTryOn} disabled={isLoading}>
                <Wand2 className="w-5 h-5" /> Try On Garment
              </button>
              {generatedImage && (
                <button className="secondary-btn" onClick={findSimilarProducts}>
                  <Search className="w-5 h-5" /> Find Similar
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEAL LOOK TAB */}
        {activeTab === 'steal' && (
          <div className="tab-content steal-tab" data-testid="steal-tab">
            <div className="content-header">
              <h2>Steal the Look</h2>
              <p>Upload a celebrity or inspiration photo and see yourself in that style</p>
            </div>

            <div className="tryon-grid three-col">
              <div className="upload-section">
                <h3>Your Photo</h3>
                <div className={`upload-box ${userImagePreview ? 'has-image' : ''}`} onClick={() => fileInputRef.current?.click()}>
                  {userImagePreview ? <img src={userImagePreview} alt="Your photo" /> : <><User className="w-12 h-12" /><span>Upload Your Photo</span></>}
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'user')} hidden />
                </div>
              </div>

              <div className="upload-section">
                <h3>Inspiration Photo</h3>
                <div className={`upload-box ${garmentImagePreview ? 'has-image' : ''}`} onClick={() => garmentInputRef.current?.click()}>
                  {garmentImagePreview ? <img src={garmentImagePreview} alt="Inspiration" /> : <><Star className="w-12 h-12" /><span>Upload Celebrity/Inspiration</span></>}
                  <input ref={garmentInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'garment')} hidden />
                </div>
              </div>

              <div className="result-section">
                <h3>Your New Look</h3>
                <div className="result-box">
                  {generatedImage ? <img src={generatedImage} alt="Stolen look" /> : <div className="placeholder"><Sparkles className="w-16 h-16" /><span>Your styled look here</span></div>}
                </div>
              </div>
            </div>

            <div className="action-buttons centered">
              <button className="primary-btn" onClick={stealTheLook} disabled={isLoading}>
                <Star className="w-5 h-5" /> Steal the Look
              </button>
              {generatedImage && (
                <button className="secondary-btn" onClick={findSimilarProducts}>
                  <Search className="w-5 h-5" /> Find Similar Products
                </button>
              )}
            </div>
          </div>
        )}

        {/* FIND SIMILAR TAB */}
        {activeTab === 'similar' && (
          <div className="tab-content similar-tab" data-testid="similar-tab">
            <div className="content-header">
              <h2>Find Similar Products</h2>
              <p>Upload an outfit image and we'll find similar products you can buy</p>
            </div>

            <div className="similar-grid">
              <div className="upload-section">
                <div className={`upload-box ${searchImagePreview || generatedImage ? 'has-image' : ''}`} onClick={() => searchInputRef.current?.click()}>
                  {searchImagePreview ? (
                    <img src={searchImagePreview} alt="Search" />
                  ) : generatedImage ? (
                    <img src={generatedImage} alt="Generated" />
                  ) : (
                    <><Search className="w-12 h-12" /><span>Upload Image to Search</span></>
                  )}
                  <input ref={searchInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'search')} hidden />
                </div>
                <div className="form-group">
                  <input type="text" value={stylePrompt} onChange={(e) => setStylePrompt(e.target.value)} placeholder="Describe what you're looking for (optional)" />
                </div>
                <button className="primary-btn full-width" onClick={findSimilarProducts} disabled={isLoading}>
                  <Search className="w-5 h-5" /> Find Similar Products
                </button>
              </div>

              {similarProducts && (
                <div className="products-section">
                  {similarProducts.analysis && (
                    <div className="analysis-card">
                      <h4>AI Analysis</h4>
                      <p><strong>Item:</strong> {similarProducts.analysis.item_type}</p>
                      <p><strong>Color:</strong> {similarProducts.analysis.color}</p>
                      <p><strong>Style:</strong> {similarProducts.analysis.style}</p>
                      <p>{similarProducts.analysis.description}</p>
                    </div>
                  )}

                  <h4>Similar Products</h4>
                  <div className="products-grid">
                    {similarProducts.products?.map((product, index) => (
                      <div key={index} className="product-card">
                        <div className="product-header">
                          <h5>{product.name}</h5>
                          <span className="price">{product.price}</span>
                        </div>
                        <p className="brand">{product.brand}</p>
                        <p className="description">{product.description}</p>
                        <div className="product-meta">
                          <span className={`price-range ${product.price_range}`}>{product.price_range}</span>
                          <span className="match">{product.match_score} match</span>
                        </div>
                        <p className="why-similar">{product.why_similar}</p>
                        <a href={product.search_url} target="_blank" rel="noopener noreferrer" className="shop-btn">
                          Shop at {product.where_to_buy} <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    ))}
                  </div>

                  {similarProducts.search_queries && (
                    <div className="search-queries">
                      <h5>Try these searches:</h5>
                      <div className="query-tags">
                        {similarProducts.search_queries.map((query, i) => (
                          <a key={i} href={`https://www.google.com/search?q=${encodeURIComponent(query)}&tbm=shop`} target="_blank" rel="noopener noreferrer" className="query-tag">
                            {query} <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CHAT TAB */}
        {activeTab === 'chat' && (
          <div className="tab-content chat-tab" data-testid="chat-tab">
            <div className="content-header">
              <h2>Personal Stylist Chat</h2>
              <p>Chat with your AI fashion advisor - I know your wardrobe!</p>
            </div>

            <div className="chat-container">
              <div className="chat-messages">
                {chatMessages.length === 0 && (
                  <div className="chat-welcome">
                    <Sparkles className="w-12 h-12" />
                    <h3>Welcome to Stylo AI Chat!</h3>
                    <p>I know your wardrobe and can help you style outfits. Ask me anything!</p>
                    <div className="suggested-questions">
                      <button onClick={() => setChatInput("What should I wear to a casual brunch?")}>What should I wear to a casual brunch?</button>
                      <button onClick={() => setChatInput("How can I style my wardrobe better?")}>How can I style my wardrobe better?</button>
                      <button onClick={() => setChatInput("What's missing from my wardrobe?")}>What's missing from my wardrobe?</button>
                    </div>
                  </div>
                )}
                {chatMessages.map((msg, index) => (
                  <div key={index} className={`chat-message ${msg.role}`}>
                    <div className="message-content">
                      {msg.role === 'assistant' && <Sparkles className="w-5 h-5" />}
                      <p>{msg.content}</p>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              <div className="chat-input-container">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                  placeholder="Ask your stylist anything..."
                />
                <button onClick={sendChatMessage} disabled={isLoading || !chatInput.trim()}>
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

// =====================
// MAIN APP ROUTER
// =====================

function App() {
  const { user, loading, login, signup, logout } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <Sparkles className="w-12 h-12" />
        <p>Loading Stylo AI...</p>
      </div>
    );
  }

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage user={user} onLogout={logout} />} />
          <Route path="/auth" element={user ? <Navigate to="/app" /> : <AuthPage onLogin={login} onSignup={signup} />} />
          <Route path="/app" element={user ? <MainApp user={user} onLogout={logout} /> : <Navigate to="/auth" />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
