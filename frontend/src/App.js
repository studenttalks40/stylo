import { useState, useEffect, useRef } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { Sparkles, Upload, Camera, Shirt, MessageCircle, Search, MapPin, Heart, Wand2, ChevronRight, Star, ArrowRight, X, Send, Image, RefreshCw, ShoppingBag, Trash2, Plus, Menu, Home, User } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// =====================
// LANDING PAGE
// =====================

const LandingPage = () => {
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
      title: "Wardrobe Scanner",
      description: "Scan your closet and let AI create perfect outfit combinations from clothes you already own."
    },
    {
      icon: <MessageCircle className="w-8 h-8" />,
      title: "Personal Stylist Chat",
      description: "Chat with your AI stylist for personalized fashion advice, color matching, and style tips."
    },
    {
      icon: <Star className="w-8 h-8" />,
      title: "Steal the Look",
      description: "Upload celebrity or inspiration photos and get affordable alternatives that match your style."
    },
    {
      icon: <MapPin className="w-8 h-8" />,
      title: "Location Smart Styling",
      description: "Get weather and location-appropriate outfit suggestions wherever you go."
    },
    {
      icon: <Search className="w-8 h-8" />,
      title: "Find Similar Products",
      description: "Like an outfit? Get direct links to buy similar or exact products from across the web."
    }
  ];

  const testimonials = [
    {
      name: "Sarah M.",
      text: "StyleGenie completely transformed how I shop! I can try on clothes virtually before buying.",
      rating: 5
    },
    {
      name: "James L.",
      text: "The AI stylist gave me better advice than any personal shopper I've had.",
      rating: 5
    },
    {
      name: "Emma K.",
      text: "I love the wardrobe feature - it helped me realize I had so many outfit options!",
      rating: 5
    }
  ];

  return (
    <div className="landing-page">
      {/* Navigation */}
      <nav className="landing-nav">
        <div className="nav-container">
          <div className="nav-logo">
            <Sparkles className="logo-icon" />
            <span>StyleGenie</span>
          </div>
          <div className={`nav-links ${isMenuOpen ? 'open' : ''}`}>
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#testimonials">Reviews</a>
            <button className="nav-cta" onClick={() => navigate('/app')} data-testid="get-started-btn">
              Get Started <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <button className="mobile-menu" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            <Menu />
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">
            <Sparkles className="w-4 h-4" />
            AI-Powered Fashion Assistant
          </div>
          <h1>Your Personal <span className="gradient-text">AI Stylist</span></h1>
          <p className="hero-subtitle">
            Transform your wardrobe with virtual try-ons, personalized styling advice, 
            and smart shopping recommendations. Look your best for every occasion.
          </p>
          <div className="hero-cta">
            <button className="primary-btn" onClick={() => navigate('/app')} data-testid="start-styling-btn">
              Start Styling Now
              <Wand2 className="w-5 h-5" />
            </button>
            <button className="secondary-btn" onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}>
              Learn More
            </button>
          </div>
          <div className="hero-stats">
            <div className="stat">
              <span className="stat-number">10K+</span>
              <span className="stat-label">Happy Users</span>
            </div>
            <div className="stat">
              <span className="stat-number">50K+</span>
              <span className="stat-label">Outfits Created</span>
            </div>
            <div className="stat">
              <span className="stat-number">4.9</span>
              <span className="stat-label">User Rating</span>
            </div>
          </div>
        </div>
        <div className="hero-image">
          <div className="hero-image-container">
            <img 
              src="https://images.unsplash.com/photo-1551232864-3f0890e580d9?w=600&q=80" 
              alt="Fashion styling" 
              className="hero-img"
            />
            <div className="floating-card card-1">
              <Shirt className="w-5 h-5" />
              <span>Try-On Ready</span>
            </div>
            <div className="floating-card card-2">
              <Heart className="w-5 h-5" />
              <span>Style Match 98%</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="features-section">
        <div className="section-header">
          <span className="section-badge">Features</span>
          <h2>Everything You Need for Perfect Style</h2>
          <p>Discover how StyleGenie transforms your fashion journey</p>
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

      {/* How It Works Section */}
      <section id="how-it-works" className="how-it-works-section">
        <div className="section-header">
          <span className="section-badge">How It Works</span>
          <h2>Style Yourself in 3 Simple Steps</h2>
        </div>
        <div className="steps-container">
          <div className="step">
            <div className="step-number">1</div>
            <div className="step-image">
              <img src="https://images.unsplash.com/photo-1611042553484-d61f84d22784?w=400&q=80" alt="Upload" />
            </div>
            <h3>Upload Your Photo</h3>
            <p>Take a photo or upload an existing one of yourself</p>
          </div>
          <div className="step-arrow">
            <ChevronRight className="w-8 h-8" />
          </div>
          <div className="step">
            <div className="step-number">2</div>
            <div className="step-image">
              <img src="https://images.unsplash.com/photo-1630420897833-1d453402f4a1?w=400&q=80" alt="Style" />
            </div>
            <h3>Describe Your Style</h3>
            <p>Tell us the occasion or style you're going for</p>
          </div>
          <div className="step-arrow">
            <ChevronRight className="w-8 h-8" />
          </div>
          <div className="step">
            <div className="step-number">3</div>
            <div className="step-image">
              <img src="https://images.unsplash.com/photo-1562572159-4efc207f5aff?w=400&q=80" alt="Result" />
            </div>
            <h3>Get Your Look</h3>
            <p>See yourself in the perfect outfit and shop similar items</p>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="testimonials-section">
        <div className="section-header">
          <span className="section-badge">Reviews</span>
          <h2>Loved by Fashion Enthusiasts</h2>
        </div>
        <div className="testimonials-grid">
          {testimonials.map((testimonial, index) => (
            <div key={index} className="testimonial-card">
              <div className="stars">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 filled" />
                ))}
              </div>
              <p>"{testimonial.text}"</p>
              <span className="author">— {testimonial.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-content">
          <h2>Ready to Transform Your Style?</h2>
          <p>Join thousands of users who have discovered their perfect look with StyleGenie</p>
          <button className="primary-btn large" onClick={() => navigate('/app')} data-testid="cta-start-btn">
            Start Your Style Journey
            <Sparkles className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-logo">
            <Sparkles className="logo-icon" />
            <span>StyleGenie</span>
          </div>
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

const MainApp = () => {
  const [activeTab, setActiveTab] = useState('tryon');
  const [userImage, setUserImage] = useState(null);
  const [userImagePreview, setUserImagePreview] = useState(null);
  const [garmentImage, setGarmentImage] = useState(null);
  const [garmentImagePreview, setGarmentImagePreview] = useState(null);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState(null);
  
  // Form states
  const [occasion, setOccasion] = useState('');
  const [stylePrompt, setStylePrompt] = useState('');
  const [garmentType, setGarmentType] = useState('top');
  
  // Chat states
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatContext, setChatContext] = useState({ occasion: '', weather: '', location: '' });
  
  // Wardrobe states
  const [wardrobeItems, setWardrobeItems] = useState([]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('top');
  
  // Smart styling states
  const [location, setLocation] = useState('');
  const [weather, setWeather] = useState('');
  const [eventType, setEventType] = useState('');

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const garmentInputRef = useRef(null);

  useEffect(() => {
    if (activeTab === 'wardrobe') {
      fetchWardrobe();
    }
  }, [activeTab]);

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
        } else {
          setGarmentImage(base64);
          setGarmentImagePreview(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const generateTryOn = async () => {
    if (!userImage) {
      setError('Please upload your photo first');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Analyzing your photo and creating the perfect outfit...');
    setError(null);

    try {
      const response = await axios.post(`${API}/tryon/generate`, {
        user_image: userImage,
        prompt: stylePrompt || 'Create a stylish outfit',
        occasion: occasion,
        style_preferences: stylePrompt
      });

      setGeneratedImage(response.data.generated_image);
      setLoadingMessage('');
    } catch (err) {
      console.error('Try-on error:', err);
      setError(err.response?.data?.detail || 'Failed to generate outfit. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const generateGarmentTryOn = async () => {
    if (!userImage || !garmentImage) {
      setError('Please upload both your photo and the garment image');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Fitting the garment to your photo...');
    setError(null);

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
      setError(err.response?.data?.detail || 'Failed to try on garment. Please try again.');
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
        occasion: chatContext.occasion,
        weather: chatContext.weather,
        location: chatContext.location
      });

      setChatMessages(prev => [...prev, { role: 'assistant', content: response.data.response }]);
    } catch (err) {
      console.error('Chat error:', err);
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I had trouble processing that. Please try again.' }]);
    } finally {
      setIsLoading(false);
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

    try {
      await axios.post(`${API}/wardrobe/add`, {
        name: newItemName,
        category: newItemCategory,
        image: garmentImage
      });
      
      fetchWardrobe();
      setNewItemName('');
      setGarmentImage(null);
      setGarmentImagePreview(null);
    } catch (err) {
      console.error('Add wardrobe error:', err);
      setError('Failed to add item to wardrobe');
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

  const styleFromWardrobe = async () => {
    if (!occasion) {
      setError('Please specify an occasion');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Creating outfit suggestions from your wardrobe...');

    try {
      const formData = new FormData();
      formData.append('occasion', occasion);
      formData.append('mood', stylePrompt || 'casual');
      formData.append('weather', weather || 'moderate');

      const response = await axios.post(`${API}/wardrobe/style`, formData);
      
      setChatMessages([{ role: 'assistant', content: response.data.suggestions }]);
      setActiveTab('chat');
    } catch (err) {
      console.error('Wardrobe style error:', err);
      setError('Failed to generate wardrobe suggestions');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const generateSmartStyle = async () => {
    if (!userImage || !location || !weather || !eventType) {
      setError('Please fill in all fields for smart styling');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Creating location-smart outfit...');
    setError(null);

    try {
      const formData = new FormData();
      formData.append('user_image', userImage);
      formData.append('location', location);
      formData.append('weather', weather);
      formData.append('event_type', eventType);

      const response = await axios.post(`${API}/smart-style`, formData);
      setGeneratedImage(response.data.generated_image);
    } catch (err) {
      console.error('Smart style error:', err);
      setError(err.response?.data?.detail || 'Failed to generate smart style');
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
    setError(null);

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

  const clearAll = () => {
    setUserImage(null);
    setUserImagePreview(null);
    setGarmentImage(null);
    setGarmentImagePreview(null);
    setGeneratedImage(null);
    setError(null);
    setStylePrompt('');
    setOccasion('');
  };

  const tabs = [
    { id: 'tryon', label: 'Try On', icon: <Camera className="w-5 h-5" /> },
    { id: 'garment', label: 'Garment', icon: <Shirt className="w-5 h-5" /> },
    { id: 'steal', label: 'Steal Look', icon: <Star className="w-5 h-5" /> },
    { id: 'smart', label: 'Smart Style', icon: <MapPin className="w-5 h-5" /> },
    { id: 'wardrobe', label: 'Wardrobe', icon: <ShoppingBag className="w-5 h-5" /> },
    { id: 'chat', label: 'Stylist', icon: <MessageCircle className="w-5 h-5" /> },
  ];

  const occasions = [
    'Wedding', 'Office', 'Date Night', 'Party', 'Casual Outing', 
    'Beach', 'Formal Event', 'Interview', 'Festival', 'Brunch'
  ];

  return (
    <div className="main-app" data-testid="main-app">
      {/* App Header */}
      <header className="app-header">
        <Link to="/" className="app-logo">
          <Sparkles className="w-6 h-6" />
          <span>StyleGenie</span>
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
      </header>

      {/* Main Content */}
      <main className="app-main">
        {/* Error Display */}
        {error && (
          <div className="error-banner" data-testid="error-banner">
            <span>{error}</span>
            <button onClick={() => setError(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Loading Overlay */}
        {isLoading && (
          <div className="loading-overlay" data-testid="loading-overlay">
            <div className="loading-content">
              <div className="loading-spinner"></div>
              <p>{loadingMessage || 'Processing...'}</p>
            </div>
          </div>
        )}

        {/* Try On Tab */}
        {activeTab === 'tryon' && (
          <div className="tab-content tryon-tab" data-testid="tryon-tab">
            <div className="content-header">
              <h2>Virtual Try-On</h2>
              <p>Upload your photo and describe the outfit you want to try</p>
            </div>

            <div className="tryon-grid">
              {/* Upload Section */}
              <div className="upload-section">
                <div 
                  className={`upload-box ${userImagePreview ? 'has-image' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="user-upload-box"
                >
                  {userImagePreview ? (
                    <img src={userImagePreview} alt="Your photo" />
                  ) : (
                    <>
                      <Upload className="w-12 h-12" />
                      <span>Upload Your Photo</span>
                      <small>Click or drag and drop</small>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'user')}
                    hidden
                    data-testid="user-file-input"
                  />
                </div>

                {/* Occasion Selection */}
                <div className="form-group">
                  <label>What's the Occasion?</label>
                  <div className="occasion-tags">
                    {occasions.map(occ => (
                      <button
                        key={occ}
                        className={`tag ${occasion === occ ? 'selected' : ''}`}
                        onClick={() => setOccasion(occ)}
                        data-testid={`occasion-${occ.toLowerCase().replace(' ', '-')}`}
                      >
                        {occ}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Style Prompt */}
                <div className="form-group">
                  <label>Describe Your Desired Style</label>
                  <textarea
                    value={stylePrompt}
                    onChange={(e) => setStylePrompt(e.target.value)}
                    placeholder="E.g., 'A elegant black dress with gold accessories' or 'Smart casual with blue tones'"
                    rows={3}
                    data-testid="style-prompt-input"
                  />
                </div>

                <div className="action-buttons">
                  <button className="primary-btn" onClick={generateTryOn} disabled={isLoading} data-testid="generate-outfit-btn">
                    <Wand2 className="w-5 h-5" />
                    Generate Outfit
                  </button>
                  <button className="secondary-btn" onClick={clearAll} data-testid="clear-btn">
                    <RefreshCw className="w-5 h-5" />
                    Clear
                  </button>
                </div>
              </div>

              {/* Result Section */}
              <div className="result-section">
                <h3>Your New Look</h3>
                <div className="result-box" data-testid="result-box">
                  {generatedImage ? (
                    <img src={generatedImage} alt="Generated outfit" data-testid="generated-image" />
                  ) : (
                    <div className="placeholder">
                      <Image className="w-16 h-16" />
                      <span>Your styled look will appear here</span>
                    </div>
                  )}
                </div>
                {generatedImage && (
                  <div className="result-actions">
                    <button className="primary-btn" onClick={generateTryOn}>
                      <RefreshCw className="w-4 h-4" />
                      Regenerate
                    </button>
                    <button className="secondary-btn">
                      <Search className="w-4 h-4" />
                      Find Similar
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Garment Try-On Tab */}
        {activeTab === 'garment' && (
          <div className="tab-content garment-tab" data-testid="garment-tab">
            <div className="content-header">
              <h2>Try On Specific Garment</h2>
              <p>Upload your photo and a garment to see how it looks on you</p>
            </div>

            <div className="tryon-grid three-col">
              {/* User Photo */}
              <div className="upload-section">
                <h3>Your Photo</h3>
                <div 
                  className={`upload-box ${userImagePreview ? 'has-image' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {userImagePreview ? (
                    <img src={userImagePreview} alt="Your photo" />
                  ) : (
                    <>
                      <User className="w-12 h-12" />
                      <span>Upload Your Photo</span>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'user')}
                    hidden
                  />
                </div>
              </div>

              {/* Garment Photo */}
              <div className="upload-section">
                <h3>Garment Image</h3>
                <div 
                  className={`upload-box ${garmentImagePreview ? 'has-image' : ''}`}
                  onClick={() => garmentInputRef.current?.click()}
                >
                  {garmentImagePreview ? (
                    <img src={garmentImagePreview} alt="Garment" />
                  ) : (
                    <>
                      <Shirt className="w-12 h-12" />
                      <span>Upload Garment</span>
                    </>
                  )}
                  <input
                    ref={garmentInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'garment')}
                    hidden
                  />
                </div>

                <div className="form-group">
                  <label>Garment Type</label>
                  <select value={garmentType} onChange={(e) => setGarmentType(e.target.value)} data-testid="garment-type-select">
                    <option value="top">Top / Shirt</option>
                    <option value="bottom">Bottom / Pants</option>
                    <option value="dress">Dress</option>
                    <option value="jacket">Jacket / Outerwear</option>
                    <option value="shoes">Shoes</option>
                  </select>
                </div>
              </div>

              {/* Result */}
              <div className="result-section">
                <h3>Try-On Result</h3>
                <div className="result-box">
                  {generatedImage ? (
                    <img src={generatedImage} alt="Try-on result" />
                  ) : (
                    <div className="placeholder">
                      <Image className="w-16 h-16" />
                      <span>Result will appear here</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group centered">
              <textarea
                value={stylePrompt}
                onChange={(e) => setStylePrompt(e.target.value)}
                placeholder="Any specific instructions? E.g., 'Make it look casual' or 'Add matching accessories'"
                rows={2}
              />
            </div>

            <div className="action-buttons centered">
              <button className="primary-btn" onClick={generateGarmentTryOn} disabled={isLoading} data-testid="try-on-garment-btn">
                <Wand2 className="w-5 h-5" />
                Try On Garment
              </button>
              <button className="secondary-btn" onClick={clearAll}>
                <RefreshCw className="w-5 h-5" />
                Clear All
              </button>
            </div>
          </div>
        )}

        {/* Steal the Look Tab */}
        {activeTab === 'steal' && (
          <div className="tab-content steal-tab" data-testid="steal-tab">
            <div className="content-header">
              <h2>Steal the Look</h2>
              <p>Upload a celebrity or inspiration photo and see yourself in that style</p>
            </div>

            <div className="tryon-grid three-col">
              <div className="upload-section">
                <h3>Your Photo</h3>
                <div 
                  className={`upload-box ${userImagePreview ? 'has-image' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {userImagePreview ? (
                    <img src={userImagePreview} alt="Your photo" />
                  ) : (
                    <>
                      <User className="w-12 h-12" />
                      <span>Upload Your Photo</span>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'user')}
                    hidden
                  />
                </div>
              </div>

              <div className="upload-section">
                <h3>Inspiration Photo</h3>
                <div 
                  className={`upload-box ${garmentImagePreview ? 'has-image' : ''}`}
                  onClick={() => garmentInputRef.current?.click()}
                >
                  {garmentImagePreview ? (
                    <img src={garmentImagePreview} alt="Inspiration" />
                  ) : (
                    <>
                      <Star className="w-12 h-12" />
                      <span>Upload Celebrity/Inspiration</span>
                    </>
                  )}
                  <input
                    ref={garmentInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'garment')}
                    hidden
                  />
                </div>
              </div>

              <div className="result-section">
                <h3>Your New Look</h3>
                <div className="result-box">
                  {generatedImage ? (
                    <img src={generatedImage} alt="Stolen look" />
                  ) : (
                    <div className="placeholder">
                      <Sparkles className="w-16 h-16" />
                      <span>Your styled look will appear here</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group centered">
              <label>Budget Preference (Optional)</label>
              <input
                type="text"
                value={stylePrompt}
                onChange={(e) => setStylePrompt(e.target.value)}
                placeholder="E.g., 'Budget friendly' or 'Under $500'"
              />
            </div>

            <div className="action-buttons centered">
              <button className="primary-btn" onClick={stealTheLook} disabled={isLoading} data-testid="steal-look-btn">
                <Star className="w-5 h-5" />
                Steal the Look
              </button>
            </div>
          </div>
        )}

        {/* Smart Style Tab */}
        {activeTab === 'smart' && (
          <div className="tab-content smart-tab" data-testid="smart-tab">
            <div className="content-header">
              <h2>Location Smart Styling</h2>
              <p>Get weather and event-appropriate outfit suggestions</p>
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
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'user')}
                    hidden
                  />
                </div>

                <div className="form-group">
                  <label>Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="E.g., Paris, New York, Mumbai"
                    data-testid="location-input"
                  />
                </div>

                <div className="form-group">
                  <label>Weather</label>
                  <select value={weather} onChange={(e) => setWeather(e.target.value)} data-testid="weather-select">
                    <option value="">Select weather</option>
                    <option value="Hot and sunny">Hot and sunny</option>
                    <option value="Warm">Warm</option>
                    <option value="Mild">Mild</option>
                    <option value="Cool">Cool</option>
                    <option value="Cold">Cold</option>
                    <option value="Rainy">Rainy</option>
                    <option value="Snowy">Snowy</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Event Type</label>
                  <input
                    type="text"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    placeholder="E.g., Business meeting, Sightseeing, Dinner"
                    data-testid="event-type-input"
                  />
                </div>

                <button className="primary-btn full-width" onClick={generateSmartStyle} disabled={isLoading} data-testid="smart-style-btn">
                  <MapPin className="w-5 h-5" />
                  Get Smart Style
                </button>
              </div>

              <div className="result-section">
                <h3>Your Weather-Ready Look</h3>
                <div className="result-box">
                  {generatedImage ? (
                    <img src={generatedImage} alt="Smart styled outfit" />
                  ) : (
                    <div className="placeholder">
                      <MapPin className="w-16 h-16" />
                      <span>Your location-appropriate outfit will appear here</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wardrobe Tab */}
        {activeTab === 'wardrobe' && (
          <div className="tab-content wardrobe-tab" data-testid="wardrobe-tab">
            <div className="content-header">
              <h2>My Wardrobe</h2>
              <p>Manage your closet and get outfit suggestions from your own clothes</p>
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
                  <input
                    ref={garmentInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'garment')}
                    hidden
                  />
                </div>
                <div className="item-details">
                  <input
                    type="text"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="Item name"
                    data-testid="item-name-input"
                  />
                  <select value={newItemCategory} onChange={(e) => setNewItemCategory(e.target.value)} data-testid="item-category-select">
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                    <option value="dress">Dress</option>
                    <option value="outerwear">Outerwear</option>
                    <option value="shoes">Shoes</option>
                    <option value="accessory">Accessory</option>
                  </select>
                  <button className="primary-btn" onClick={addWardrobeItem} data-testid="add-item-btn">
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
              </div>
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
                        <span className="item-category">{item.category}</span>
                      </div>
                      <button className="delete-btn" onClick={() => deleteWardrobeItem(item.id)}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Style from Wardrobe */}
            {wardrobeItems.length > 0 && (
              <div className="style-from-wardrobe">
                <h3>Style Me From My Wardrobe</h3>
                <div className="style-form">
                  <div className="form-group">
                    <label>Occasion</label>
                    <input
                      type="text"
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      placeholder="E.g., Office, Date night, Casual day out"
                      data-testid="wardrobe-occasion-input"
                    />
                  </div>
                  <button className="primary-btn" onClick={styleFromWardrobe} data-testid="get-outfit-ideas-btn">
                    <Wand2 className="w-5 h-5" />
                    Get Outfit Ideas
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Chat Tab */}
        {activeTab === 'chat' && (
          <div className="tab-content chat-tab" data-testid="chat-tab">
            <div className="content-header">
              <h2>Personal Stylist Chat</h2>
              <p>Chat with your AI fashion advisor for personalized style advice</p>
            </div>

            {/* Context Settings */}
            <div className="chat-context">
              <div className="context-item">
                <label>Occasion</label>
                <input
                  type="text"
                  value={chatContext.occasion}
                  onChange={(e) => setChatContext({...chatContext, occasion: e.target.value})}
                  placeholder="E.g., Wedding"
                />
              </div>
              <div className="context-item">
                <label>Weather</label>
                <input
                  type="text"
                  value={chatContext.weather}
                  onChange={(e) => setChatContext({...chatContext, weather: e.target.value})}
                  placeholder="E.g., Warm"
                />
              </div>
              <div className="context-item">
                <label>Location</label>
                <input
                  type="text"
                  value={chatContext.location}
                  onChange={(e) => setChatContext({...chatContext, location: e.target.value})}
                  placeholder="E.g., Miami"
                />
              </div>
            </div>

            {/* Chat Messages */}
            <div className="chat-container">
              <div className="chat-messages" data-testid="chat-messages">
                {chatMessages.length === 0 && (
                  <div className="chat-welcome">
                    <Sparkles className="w-12 h-12" />
                    <h3>Welcome to StyleGenie Chat!</h3>
                    <p>Ask me anything about fashion, styling, or outfit recommendations.</p>
                    <div className="suggested-questions">
                      <button onClick={() => setChatInput("What should I wear to a summer wedding?")}>
                        What should I wear to a summer wedding?
                      </button>
                      <button onClick={() => setChatInput("How do I build a capsule wardrobe?")}>
                        How do I build a capsule wardrobe?
                      </button>
                      <button onClick={() => setChatInput("What colors suit my skin tone?")}>
                        What colors suit my skin tone?
                      </button>
                    </div>
                  </div>
                )}
                {chatMessages.map((msg, index) => (
                  <div key={index} className={`chat-message ${msg.role}`} data-testid={`chat-message-${index}`}>
                    <div className="message-content">
                      {msg.role === 'assistant' && <Sparkles className="w-5 h-5" />}
                      <p>{msg.content}</p>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="chat-input-container">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                  placeholder="Ask your stylist anything..."
                  data-testid="chat-input"
                />
                <button onClick={sendChatMessage} disabled={isLoading || !chatInput.trim()} data-testid="send-chat-btn">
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
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/app" element={<MainApp />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
