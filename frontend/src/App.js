import { useState, useEffect, useRef, useCallback } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useNavigate, Link, Navigate } from "react-router-dom";
import axios from "axios";
import { Sparkles, Upload, Camera, Shirt, MessageCircle, Search, Heart, Wand2, ChevronRight, Star, ArrowRight, X, Send, Image, RefreshCw, ShoppingBag, Trash2, Plus, Menu, User, LogIn, LogOut, Eye, EyeOff, ExternalLink, Check, AlertCircle, Edit3, Palette, ChevronDown, Loader2, Copy, Share2 } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Hook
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
        } catch {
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
    localStorage.setItem('stylo_token', response.data.access_token);
    setToken(response.data.access_token);
    setUser(response.data.user);
    return response.data.user;
  };

  const signup = async (email, password, name) => {
    const response = await axios.post(`${API}/auth/signup`, { email, password, name });
    localStorage.setItem('stylo_token', response.data.access_token);
    setToken(response.data.access_token);
    setUser(response.data.user);
    return response.data.user;
  };

  const logout = () => {
    localStorage.removeItem('stylo_token');
    setToken(null);
    setUser(null);
  };

  const updateUser = (userData) => setUser(userData);

  return { user, token, loading, login, signup, logout, updateUser };
};

// API helper with auth
const apiCall = async (method, endpoint, data = null, token = null) => {
  const config = {
    method,
    url: `${API}${endpoint}`,
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  };
  if (data) config.data = data;
  return axios(config);
};

// Auth Page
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
      if (isLogin) await onLogin(email, password);
      else await onSignup(email, password, name);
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
          <Link to="/" className="auth-logo"><Sparkles className="w-8 h-8" /><span>Stylo AI</span></Link>
          <h1>{isLogin ? 'Welcome Back' : 'Create Account'}</h1>
          <p>{isLogin ? 'Sign in to continue' : 'Start your style journey'}</p>
        </div>
        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="auth-error"><AlertCircle className="w-4 h-4" />{error}</div>}
          {!isLogin && (
            <div className="form-group">
              <label>Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required={!isLogin} />
            </div>
          )}
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <div className="password-input">
              <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
              <button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button>
            </div>
          </div>
          <button type="submit" className="btn-primary full" disabled={loading}>
            {loading ? <Loader2 className="w-5 h-5 spin" /> : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>
        <div className="auth-switch">
          <span>{isLogin ? "Don't have an account?" : "Already have an account?"}</span>
          <button onClick={() => { setIsLogin(!isLogin); setError(''); }}>{isLogin ? 'Sign Up' : 'Sign In'}</button>
        </div>
      </div>
    </div>
  );
};

// Landing Page
const LandingPage = ({ user }) => {
  const navigate = useNavigate();
  const features = [
    { icon: <Camera />, title: "Smart Try-On", desc: "AI analyzes your features and creates perfect outfits" },
    { icon: <Sparkles />, title: "Biometric Analysis", desc: "Detects skin tone, face shape, body type & color season" },
    { icon: <Shirt />, title: "Smart Wardrobe", desc: "AI identifies your clothes and suggests combinations" },
    { icon: <Search />, title: "Find Similar", desc: "Shop the look with links from top fashion stores" },
    { icon: <Star />, title: "Steal the Look", desc: "Recreate celebrity styles on yourself" },
    { icon: <MessageCircle />, title: "AI Stylist Chat", desc: "Personal fashion advisor that knows your style" }
  ];

  return (
    <div className="landing">
      <nav className="landing-nav">
        <div className="nav-inner">
          <Link to="/" className="logo"><Sparkles /><span>Stylo AI</span></Link>
          <div className="nav-links">
            <a href="#features">Features</a>
            <a href="#how">How it Works</a>
            {user ? (
              <button className="btn-primary" onClick={() => navigate('/app')}>Open App <ArrowRight className="w-4 h-4" /></button>
            ) : (
              <button className="btn-primary" onClick={() => navigate('/auth')}>Get Started <ArrowRight className="w-4 h-4" /></button>
            )}
          </div>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-content">
          <span className="badge"><Sparkles className="w-4 h-4" />AI-Powered Fashion</span>
          <h1>Your Personal <span className="gradient">AI Stylist</span></h1>
          <p>Advanced AI analyzes your unique features - skin tone, body type, color season - and creates hyper-personalized outfits with photorealistic visualizations.</p>
          <div className="hero-btns">
            <button className="btn-primary lg" onClick={() => navigate(user ? '/app' : '/auth')}><Wand2 className="w-5 h-5" />{user ? 'Open App' : 'Start Free'}</button>
            <button className="btn-secondary lg" onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}>Learn More</button>
          </div>
        </div>
        <div className="hero-visual">
          <img src="https://images.unsplash.com/photo-1551232864-3f0890e580d9?w=500&q=80" alt="Fashion" />
          <div className="float-card top"><Sparkles className="w-4 h-4" />AI Analyzed</div>
          <div className="float-card bottom"><Heart className="w-4 h-4" />Perfect Match</div>
        </div>
      </section>

      <section id="features" className="features">
        <h2>Everything You Need</h2>
        <div className="features-grid">
          {features.map((f, i) => (
            <div key={i} className="feature-card">
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="how-section">
        <h2>How It Works</h2>
        <div className="steps">
          <div className="step"><div className="step-num">1</div><h3>Upload Photo</h3><p>AI analyzes your unique features</p></div>
          <ChevronRight className="step-arrow" />
          <div className="step"><div className="step-num">2</div><h3>Get Styled</h3><p>Receive personalized outfit suggestions</p></div>
          <ChevronRight className="step-arrow" />
          <div className="step"><div className="step-num">3</div><h3>Shop & Try</h3><p>Find similar products and virtual try-on</p></div>
        </div>
      </section>

      <section className="cta">
        <h2>Ready to Transform Your Style?</h2>
        <p>Join thousands discovering their perfect look</p>
        <button className="btn-primary lg" onClick={() => navigate(user ? '/app' : '/auth')}><Sparkles className="w-5 h-5" />Start Now</button>
      </section>

      <footer className="footer">
        <div className="footer-inner">
          <div className="logo"><Sparkles /><span>Stylo AI</span></div>
          <p>AI-powered personal fashion assistant</p>
        </div>
      </footer>
    </div>
  );
};

// Main App
const MainApp = ({ user, token, onLogout, updateUser }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('wardrobe');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Images
  const [userImage, setUserImage] = useState(null);
  const [userImagePreview, setUserImagePreview] = useState(null);
  const [garmentImage, setGarmentImage] = useState(null);
  const [garmentPreview, setGarmentPreview] = useState(null);
  const [generatedImage, setGeneratedImage] = useState(null);

  // Form
  const [occasion, setOccasion] = useState('');
  const [textPrompt, setTextPrompt] = useState('');
  const [changeBackground, setChangeBackground] = useState(false);

  // Wardrobe
  const [wardrobeItems, setWardrobeItems] = useState([]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('top');
  const [outfitSuggestions, setOutfitSuggestions] = useState(null);

  // Similar Products
  const [similarProducts, setSimilarProducts] = useState(null);

  // Chat
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');

  // Biometric
  const [biometricProfile, setBiometricProfile] = useState(user?.biometric_profile || null);

  // Edit mode
  const [editMode, setEditMode] = useState(false);
  const [editArea, setEditArea] = useState('top');

  const fileRef = useRef(null);
  const garmentRef = useRef(null);
  const chatEndRef = useRef(null);

  useEffect(() => { fetchWardrobe(); loadChatHistory(); }, []);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMessages]);

  const handleImageUpload = (e, type) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result.split(',')[1];
        if (type === 'user') { setUserImage(base64); setUserImagePreview(reader.result); }
        else { setGarmentImage(base64); setGarmentPreview(reader.result); }
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePaste = useCallback((e) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64 = reader.result.split(',')[1];
            if (!userImage) { setUserImage(base64); setUserImagePreview(reader.result); }
            else { setGarmentImage(base64); setGarmentPreview(reader.result); }
          };
          reader.readAsDataURL(file);
        }
      }
    }
  }, [userImage]);

  useEffect(() => {
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [handlePaste]);

  const fetchWardrobe = async () => {
    try {
      const res = await apiCall('get', '/wardrobe', null, token);
      setWardrobeItems(res.data);
    } catch (e) { console.error(e); }
  };

  const loadChatHistory = async () => {
    try {
      const res = await apiCall('get', '/stylist/history', null, token);
      if (res.data.messages) setChatMessages(res.data.messages.slice(-50));
    } catch (e) { console.error(e); }
  };

  const analyzeBiometrics = async () => {
    if (!userImage) { setError('Please upload your photo first'); return; }
    setIsLoading(true);
    setLoadingMsg('Analyzing your unique features...');
    try {
      const res = await apiCall('post', '/analyze/biometrics', { image: userImage }, token);
      setBiometricProfile(res.data);
      if (updateUser && user) updateUser({ ...user, biometric_profile: res.data });
      setSuccess('Biometric analysis complete!');
    } catch (e) {
      setError('Analysis failed');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const generateOutfit = async () => {
    if (!userImage) { setError('Please upload your photo'); return; }
    if (!occasion) { setError('Please select an occasion'); return; }
    setIsLoading(true);
    setLoadingMsg('Creating your perfect outfit...');
    setGeneratedImage(null);
    try {
      const res = await apiCall('post', '/outfit/generate', {
        user_image: userImage,
        occasion,
        text_prompt: textPrompt,
        change_background: changeBackground
      }, token);
      setGeneratedImage(res.data.generated_image);
      if (res.data.biometric_profile && !biometricProfile) {
        setBiometricProfile(res.data.biometric_profile);
      }
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to generate outfit');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const editOutfit = async () => {
    if (!userImage || !generatedImage) { setError('Generate an outfit first'); return; }
    setIsLoading(true);
    setLoadingMsg(`Editing ${editArea}...`);
    try {
      const res = await apiCall('post', '/outfit/edit', {
        user_image: userImage,
        generated_image: generatedImage.split(',')[1],
        edit_area: editArea,
        new_prompt: textPrompt
      }, token);
      setGeneratedImage(res.data.generated_image);
    } catch (e) {
      setError('Edit failed');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
      setEditMode(false);
    }
  };

  const tryOnGarment = async () => {
    if (!userImage || !garmentImage) { setError('Upload both images'); return; }
    setIsLoading(true);
    setLoadingMsg('Fitting garment...');
    try {
      const res = await apiCall('post', '/tryon/garment', {
        user_image: userImage,
        garment_image: garmentImage,
        change_background: changeBackground,
        add_accessories: !!textPrompt,
        accessories_prompt: textPrompt
      }, token);
      setGeneratedImage(res.data.generated_image);
    } catch (e) {
      setError('Try-on failed');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const stealLook = async () => {
    if (!userImage || !garmentImage) { setError('Upload both images'); return; }
    setIsLoading(true);
    setLoadingMsg('Recreating the look...');
    try {
      const res = await apiCall('post', '/steal-look', {
        user_image: userImage,
        celebrity_image: garmentImage,
        budget: textPrompt
      }, token);
      setGeneratedImage(res.data.generated_image);
      if (res.data.similar_products) setSimilarProducts({ items: res.data.similar_products });
    } catch (e) {
      setError('Steal look failed');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const findSimilar = async (imageToSearch = null) => {
    const img = imageToSearch || (generatedImage ? generatedImage.split(',')[1] : userImage);
    if (!img) { setError('No image to search'); return; }
    setIsLoading(true);
    setLoadingMsg('Finding similar products...');
    try {
      const res = await apiCall('post', '/products/find-similar', { image: img, item_type: 'all' }, token);
      setSimilarProducts(res.data);
      setActiveTab('similar');
    } catch (e) {
      setError('Search failed');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const addToWardrobe = async () => {
    if (!garmentImage || !newItemName) { setError('Provide name and image'); return; }
    setIsLoading(true);
    setLoadingMsg('AI analyzing your item...');
    try {
      await apiCall('post', `/wardrobe/add?name=${encodeURIComponent(newItemName)}&category=${newItemCategory}&image=${encodeURIComponent(garmentImage)}`, null, token);
      fetchWardrobe();
      setNewItemName('');
      setGarmentImage(null);
      setGarmentPreview(null);
      setSuccess('Item added!');
    } catch (e) {
      setError('Failed to add item');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const deleteWardrobeItem = async (id) => {
    try {
      await apiCall('delete', `/wardrobe/${id}`, null, token);
      fetchWardrobe();
    } catch (e) { console.error(e); }
  };

  const getWardrobeOutfits = async () => {
    if (!occasion) { setError('Tell me where you\'re going'); return; }
    setIsLoading(true);
    setLoadingMsg('Creating outfit combos...');
    try {
      const res = await apiCall('post', '/wardrobe/style', { occasion, specific_request: textPrompt }, token);
      setOutfitSuggestions(res.data);
    } catch (e) {
      setError('Failed to get suggestions');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const tryOnWardrobeOutfit = async (itemIds) => {
    if (!userImage) { setError('Upload your photo first'); return; }
    setIsLoading(true);
    setLoadingMsg('Creating your look...');
    try {
      const res = await apiCall('post', `/wardrobe/tryon?user_image=${encodeURIComponent(userImage)}&item_ids=${itemIds.join(',')}`, null, token);
      setGeneratedImage(res.data.generated_image);
    } catch (e) {
      setError('Try-on failed');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const sendChat = async () => {
    if (!chatInput.trim()) return;
    const newMsg = { role: 'user', content: chatInput };
    setChatMessages(prev => [...prev, newMsg]);
    setChatInput('');
    setIsLoading(true);
    try {
      const res = await apiCall('post', '/stylist/chat', { messages: [...chatMessages, newMsg] }, token);
      setChatMessages(prev => [...prev, { role: 'assistant', content: res.data.response }]);
    } catch (e) {
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, try again.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearAll = () => {
    setUserImage(null); setUserImagePreview(null);
    setGarmentImage(null); setGarmentPreview(null);
    setGeneratedImage(null); setTextPrompt(''); setOccasion('');
    setOutfitSuggestions(null); setSimilarProducts(null);
    setEditMode(false);
  };

  const occasions = ['Park', 'Office', 'Date Night', 'Party', 'Casual', 'Beach', 'Wedding', 'Interview', 'Gym', 'Brunch', 'Travel', 'Festival'];

  const tabs = [
    { id: 'wardrobe', label: 'Wardrobe', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'tryon', label: 'Try On', icon: <Camera className="w-4 h-4" /> },
    { id: 'garment', label: 'Garment', icon: <Shirt className="w-4 h-4" /> },
    { id: 'steal', label: 'Steal Look', icon: <Star className="w-4 h-4" /> },
    { id: 'similar', label: 'Find Similar', icon: <Search className="w-4 h-4" /> },
    { id: 'chat', label: 'Stylist', icon: <MessageCircle className="w-4 h-4" /> },
  ];

  return (
    <div className="app-container">
      <header className="app-header">
        <Link to="/" className="logo sm"><Sparkles className="w-5 h-5" /><span>Stylo AI</span></Link>
        <nav className="tab-nav">
          {tabs.map(t => (
            <button key={t.id} className={`tab-btn ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id)}>
              {t.icon}<span>{t.label}</span>
            </button>
          ))}
        </nav>
        <div className="user-section">
          <span className="user-name">{user?.name}</span>
          <button onClick={onLogout} className="btn-icon"><LogOut className="w-4 h-4" /></button>
        </div>
      </header>

      <main className="app-main">
        {error && <div className="toast error"><AlertCircle className="w-4 h-4" />{error}<button onClick={() => setError(null)}><X className="w-4 h-4" /></button></div>}
        {success && <div className="toast success"><Check className="w-4 h-4" />{success}<button onClick={() => setSuccess(null)}><X className="w-4 h-4" /></button></div>}
        
        {isLoading && (
          <div className="loading-overlay">
            <div className="loading-box">
              <Loader2 className="w-8 h-8 spin" />
              <p>{loadingMsg}</p>
            </div>
          </div>
        )}

        {/* WARDROBE */}
        {activeTab === 'wardrobe' && (
          <div className="tab-content">
            <div className="section-header">
              <h2>My Wardrobe</h2>
              <p>Add clothes and let AI create outfit combinations</p>
            </div>

            <div className="card">
              <h3>Add Item</h3>
              <div className="add-item-row">
                <div className={`upload-box sm ${garmentPreview ? 'has-img' : ''}`} onClick={() => garmentRef.current?.click()}>
                  {garmentPreview ? <img src={garmentPreview} alt="Item" /> : <><Plus className="w-6 h-6" /><span>Photo</span></>}
                  <input ref={garmentRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'garment')} hidden />
                </div>
                <div className="add-item-fields">
                  <input type="text" value={newItemName} onChange={(e) => setNewItemName(e.target.value)} placeholder="Item name" />
                  <select value={newItemCategory} onChange={(e) => setNewItemCategory(e.target.value)}>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                    <option value="dress">Dress</option>
                    <option value="outerwear">Outerwear</option>
                    <option value="shoes">Shoes</option>
                    <option value="accessory">Accessory</option>
                    <option value="bag">Bag</option>
                  </select>
                  <button className="btn-primary" onClick={addToWardrobe}><Plus className="w-4 h-4" />Add</button>
                </div>
              </div>
              <p className="hint">AI detects what it is even if you mislabel</p>
            </div>

            <div className="card">
              <h3>Items ({wardrobeItems.length})</h3>
              {wardrobeItems.length === 0 ? (
                <div className="empty"><ShoppingBag className="w-12 h-12" /><p>Wardrobe empty</p></div>
              ) : (
                <div className="wardrobe-grid">
                  {wardrobeItems.map(item => (
                    <div key={item.id} className="wardrobe-item">
                      <img src={`data:image/png;base64,${item.image}`} alt={item.name} />
                      <div className="item-info">
                        <span className="item-name">{item.name}</span>
                        <span className="item-meta">{item.ai_analysis?.category || item.category}</span>
                        {item.ai_analysis && <span className="ai-tag">{item.ai_analysis.primary_color} · {item.ai_analysis.style}</span>}
                      </div>
                      <button className="delete-btn" onClick={() => deleteWardrobeItem(item.id)}><Trash2 className="w-3 h-3" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {wardrobeItems.length > 0 && (
              <div className="card">
                <h3>Get Outfit Ideas</h3>
                <div className="occasion-row">
                  <span>Going to:</span>
                  <div className="tags">
                    {occasions.map(o => <button key={o} className={`tag ${occasion === o ? 'active' : ''}`} onClick={() => setOccasion(o)}>{o}</button>)}
                  </div>
                </div>
                <input type="text" value={textPrompt} onChange={(e) => setTextPrompt(e.target.value)} placeholder="Any specific request..." />
                <button className="btn-primary" onClick={getWardrobeOutfits} disabled={!occasion}><Wand2 className="w-4 h-4" />Get Ideas</button>

                {outfitSuggestions && (
                  <div className="outfit-results">
                    {outfitSuggestions.outfits?.length > 0 ? (
                      outfitSuggestions.outfits.map((o, i) => (
                        <div key={i} className="outfit-card">
                          <h4>{o.name}</h4>
                          <div className="outfit-items">
                            {o.items?.map((it, j) => <span key={j} className="item-pill">{it.name}</span>)}
                          </div>
                          <p className="tip">{o.why_it_works}</p>
                          <p className="styling">{o.styling_tip}</p>
                          <button className="btn-secondary sm" onClick={() => tryOnWardrobeOutfit(o.item_ids)}>
                            <Camera className="w-3 h-3" />Try On
                          </button>
                        </div>
                      ))
                    ) : (
                      <p>{outfitSuggestions.message || outfitSuggestions.advice}</p>
                    )}
                    {outfitSuggestions.missing_items?.length > 0 && (
                      <div className="missing"><strong>Consider adding:</strong> {outfitSuggestions.missing_items.join(', ')}</div>
                    )}
                  </div>
                )}

                {outfitSuggestions && (
                  <div className="try-on-section">
                    <h4>Try On</h4>
                    <div className="try-on-row">
                      <div className={`upload-box ${userImagePreview ? 'has-img' : ''}`} onClick={() => fileRef.current?.click()}>
                        {userImagePreview ? <img src={userImagePreview} alt="You" /> : <><Upload className="w-8 h-8" /><span>Your Photo</span></>}
                        <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'user')} hidden />
                      </div>
                      <div className="result-box">
                        {generatedImage ? (
                          <>
                            <img src={generatedImage} alt="Result" />
                            <div className="result-btns">
                              <button className="btn-sm" onClick={() => tryOnWardrobeOutfit(outfitSuggestions.outfits?.[0]?.item_ids || [])}><RefreshCw className="w-3 h-3" /></button>
                              <button className="btn-sm" onClick={() => findSimilar()}><Search className="w-3 h-3" /></button>
                            </div>
                          </>
                        ) : <div className="placeholder"><Image className="w-10 h-10" /><span>Result</span></div>}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TRY ON */}
        {activeTab === 'tryon' && (
          <div className="tab-content">
            <div className="section-header">
              <h2>Virtual Try-On</h2>
              <p>Upload photo, choose occasion, get styled</p>
            </div>

            <div className="two-col">
              <div className="col">
                <div className={`upload-box lg ${userImagePreview ? 'has-img' : ''}`} onClick={() => fileRef.current?.click()}>
                  {userImagePreview ? <img src={userImagePreview} alt="You" /> : <><Upload className="w-10 h-10" /><span>Upload/Paste Photo</span></>}
                  <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'user')} hidden />
                </div>

                {biometricProfile && (
                  <div className="biometric-card">
                    <h4>Your Profile</h4>
                    <div className="bio-grid">
                      <span><strong>Skin:</strong> {biometricProfile.skin_undertone} {biometricProfile.skin_tone}</span>
                      <span><strong>Season:</strong> {biometricProfile.color_season}</span>
                      <span><strong>Body:</strong> {biometricProfile.body_type}</span>
                      <span><strong>Face:</strong> {biometricProfile.face_shape}</span>
                    </div>
                    <div className="colors">
                      <span>Best colors:</span>
                      <div className="color-dots">{biometricProfile.best_colors?.slice(0, 6).map((c, i) => <span key={i} className="color-dot" title={c}>{c}</span>)}</div>
                    </div>
                  </div>
                )}
                {!biometricProfile && userImagePreview && (
                  <button className="btn-secondary" onClick={analyzeBiometrics}><Sparkles className="w-4 h-4" />Analyze Me</button>
                )}

                <div className="form-section">
                  <label>Occasion</label>
                  <div className="tags">{occasions.map(o => <button key={o} className={`tag ${occasion === o ? 'active' : ''}`} onClick={() => setOccasion(o)}>{o}</button>)}</div>
                </div>

                <div className="form-section">
                  <label>Style Request</label>
                  <textarea value={textPrompt} onChange={(e) => setTextPrompt(e.target.value)} placeholder="E.g., elegant black dress, add gold accessories..." rows={2} />
                </div>

                <label className="toggle"><input type="checkbox" checked={changeBackground} onChange={(e) => setChangeBackground(e.target.checked)} /><span>Change background</span></label>

                <div className="btn-row">
                  <button className="btn-primary" onClick={generateOutfit} disabled={isLoading}><Wand2 className="w-4 h-4" />Generate</button>
                  <button className="btn-secondary" onClick={clearAll}><RefreshCw className="w-4 h-4" />Clear</button>
                </div>
              </div>

              <div className="col">
                <div className="result-container">
                  <h3>Your Look</h3>
                  <div className={`result-box lg ${generatedImage ? 'has-img' : ''}`}>
                    {generatedImage ? (
                      <img src={generatedImage} alt="Generated" />
                    ) : (
                      <div className="placeholder"><Image className="w-12 h-12" /><span>Result here</span></div>
                    )}
                  </div>
                  {generatedImage && (
                    <div className="result-actions">
                      <button className="btn-sm" onClick={generateOutfit}><RefreshCw className="w-4 h-4" />New</button>
                      <button className="btn-sm" onClick={() => setEditMode(!editMode)}><Edit3 className="w-4 h-4" />Edit</button>
                      <button className="btn-sm" onClick={() => findSimilar()}><Search className="w-4 h-4" />Shop</button>
                    </div>
                  )}
                  {editMode && generatedImage && (
                    <div className="edit-panel">
                      <span>Edit:</span>
                      <select value={editArea} onChange={(e) => setEditArea(e.target.value)}>
                        <option value="top">Top</option>
                        <option value="bottom">Bottom</option>
                        <option value="shoes">Shoes</option>
                        <option value="accessories">Accessories</option>
                        <option value="full">Full outfit</option>
                      </select>
                      <input type="text" placeholder="New style..." value={textPrompt} onChange={(e) => setTextPrompt(e.target.value)} />
                      <button className="btn-primary sm" onClick={editOutfit}><Wand2 className="w-3 h-3" />Apply</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GARMENT */}
        {activeTab === 'garment' && (
          <div className="tab-content">
            <div className="section-header">
              <h2>Try On Garment</h2>
              <p>Upload your photo and a garment to see how it looks</p>
            </div>

            <div className="three-col">
              <div className="col">
                <h4>Your Photo</h4>
                <div className={`upload-box ${userImagePreview ? 'has-img' : ''}`} onClick={() => fileRef.current?.click()}>
                  {userImagePreview ? <img src={userImagePreview} alt="You" /> : <><User className="w-8 h-8" /><span>Upload</span></>}
                  <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'user')} hidden />
                </div>
              </div>
              <div className="col">
                <h4>Garment</h4>
                <div className={`upload-box ${garmentPreview ? 'has-img' : ''}`} onClick={() => garmentRef.current?.click()}>
                  {garmentPreview ? <img src={garmentPreview} alt="Garment" /> : <><Shirt className="w-8 h-8" /><span>Upload</span></>}
                  <input ref={garmentRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'garment')} hidden />
                </div>
                <input type="text" placeholder="Add accessories? (optional)" value={textPrompt} onChange={(e) => setTextPrompt(e.target.value)} />
              </div>
              <div className="col">
                <h4>Result</h4>
                <div className={`result-box ${generatedImage ? 'has-img' : ''}`}>
                  {generatedImage ? <img src={generatedImage} alt="Result" /> : <div className="placeholder"><Image className="w-8 h-8" /><span>Result</span></div>}
                </div>
              </div>
            </div>

            <div className="btn-row center">
              <button className="btn-primary" onClick={tryOnGarment}><Wand2 className="w-4 h-4" />Try On</button>
              {generatedImage && <button className="btn-secondary" onClick={() => findSimilar()}><Search className="w-4 h-4" />Find Similar</button>}
            </div>
          </div>
        )}

        {/* STEAL LOOK */}
        {activeTab === 'steal' && (
          <div className="tab-content">
            <div className="section-header">
              <h2>Steal the Look</h2>
              <p>Upload celebrity/inspiration and see yourself in that style</p>
            </div>

            <div className="three-col">
              <div className="col">
                <h4>Your Photo</h4>
                <div className={`upload-box ${userImagePreview ? 'has-img' : ''}`} onClick={() => fileRef.current?.click()}>
                  {userImagePreview ? <img src={userImagePreview} alt="You" /> : <><User className="w-8 h-8" /><span>Upload</span></>}
                  <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'user')} hidden />
                </div>
              </div>
              <div className="col">
                <h4>Inspiration</h4>
                <div className={`upload-box ${garmentPreview ? 'has-img' : ''}`} onClick={() => garmentRef.current?.click()}>
                  {garmentPreview ? <img src={garmentPreview} alt="Inspiration" /> : <><Star className="w-8 h-8" /><span>Celebrity/Inspiration</span></>}
                  <input ref={garmentRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'garment')} hidden />
                </div>
                <input type="text" placeholder="Budget preference (optional)" value={textPrompt} onChange={(e) => setTextPrompt(e.target.value)} />
              </div>
              <div className="col">
                <h4>Your New Look</h4>
                <div className={`result-box ${generatedImage ? 'has-img' : ''}`}>
                  {generatedImage ? <img src={generatedImage} alt="Result" /> : <div className="placeholder"><Sparkles className="w-8 h-8" /><span>Result</span></div>}
                </div>
              </div>
            </div>

            <div className="btn-row center">
              <button className="btn-primary" onClick={stealLook}><Star className="w-4 h-4" />Steal Look</button>
              {generatedImage && <button className="btn-secondary" onClick={() => findSimilar()}><Search className="w-4 h-4" />Shop the Look</button>}
            </div>
          </div>
        )}

        {/* FIND SIMILAR */}
        {activeTab === 'similar' && (
          <div className="tab-content">
            <div className="section-header">
              <h2>Find Similar Products</h2>
              <p>Upload an outfit and find where to buy similar items</p>
            </div>

            <div className="similar-layout">
              <div className="search-col">
                <div className={`upload-box ${userImagePreview || generatedImage ? 'has-img' : ''}`} onClick={() => fileRef.current?.click()}>
                  {generatedImage ? <img src={generatedImage} alt="Search" /> : userImagePreview ? <img src={userImagePreview} alt="Search" /> : <><Search className="w-8 h-8" /><span>Upload Image</span></>}
                  <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'user')} hidden />
                </div>
                <button className="btn-primary full" onClick={() => findSimilar()}><Search className="w-4 h-4" />Find Products</button>
              </div>

              {similarProducts && (
                <div className="products-col">
                  {similarProducts.style_summary && <p className="style-summary">{similarProducts.style_summary}</p>}
                  
                  <div className="products-grid">
                    {similarProducts.items?.map((item, i) => (
                      <div key={i} className="product-card">
                        <div className="product-header">
                          <h5>{item.item_name}</h5>
                          <span className="category">{item.category}</span>
                        </div>
                        <p className="desc">{item.description}</p>
                        <div className="keywords">{item.search_keywords?.slice(0, 3).map((k, j) => <span key={j} className="keyword">{k}</span>)}</div>
                        
                        <div className="stores">
                          {item.store_links && Object.entries(item.store_links).slice(0, 4).map(([store, url]) => (
                            <a key={store} href={url} target="_blank" rel="noopener noreferrer" className="store-link">
                              {store}<ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                        </div>
                        
                        {item.alternatives && (
                          <div className="alternatives">
                            {item.alternatives.map((alt, j) => (
                              <span key={j} className="alt">{alt.name}: {alt.price}</span>
                            ))}
                          </div>
                        )}
                        
                        <a href={item.google_shopping_url} target="_blank" rel="noopener noreferrer" className="btn-shop">
                          Shop on Google<ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CHAT */}
        {activeTab === 'chat' && (
          <div className="tab-content chat-content">
            <div className="section-header">
              <h2>AI Stylist</h2>
              <p>Your personal fashion advisor</p>
            </div>

            <div className="chat-container">
              <div className="chat-messages">
                {chatMessages.length === 0 ? (
                  <div className="chat-welcome">
                    <Sparkles className="w-10 h-10" />
                    <h3>Hey! I'm your stylist</h3>
                    <p>Ask me anything about fashion</p>
                    <div className="suggestions">
                      <button onClick={() => setChatInput("What should I wear today?")}>What should I wear?</button>
                      <button onClick={() => setChatInput("Help me plan outfits for a 3-day trip")}>Trip outfits</button>
                      <button onClick={() => setChatInput("What colors suit me?")}>My best colors</button>
                    </div>
                  </div>
                ) : (
                  chatMessages.map((msg, i) => (
                    <div key={i} className={`message ${msg.role}`}>
                      {msg.role === 'assistant' && <Sparkles className="w-4 h-4" />}
                      <p>{msg.content}</p>
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="chat-input">
                <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && sendChat()} placeholder="Ask anything..." />
                <button onClick={sendChat} disabled={!chatInput.trim()}><Send className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

// Main Router
function App() {
  const { user, token, loading, login, signup, logout, updateUser } = useAuth();

  if (loading) return <div className="loading-screen"><Sparkles className="w-10 h-10 spin" /><p>Loading...</p></div>;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage user={user} />} />
        <Route path="/auth" element={user ? <Navigate to="/app" /> : <AuthPage onLogin={login} onSignup={signup} />} />
        <Route path="/app" element={user ? <MainApp user={user} token={token} onLogout={logout} updateUser={updateUser} /> : <Navigate to="/auth" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
