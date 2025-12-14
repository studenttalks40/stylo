import { useState, useEffect, useRef, useCallback } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useNavigate, Link, Navigate } from "react-router-dom";
import axios from "axios";
import { Sparkles, Upload, Camera, Shirt, MessageCircle, Search, Heart, Wand2, ChevronRight, Star, ArrowRight, X, Send, Image, RefreshCw, ShoppingBag, Trash2, Plus, User, LogOut, Eye, EyeOff, ExternalLink, Check, AlertCircle, Edit3, Loader2 } from "lucide-react";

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
          const res = await axios.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${savedToken}` } });
          setUser(res.data);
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
    const res = await axios.post(`${API}/auth/login`, { email, password });
    localStorage.setItem('stylo_token', res.data.access_token);
    setToken(res.data.access_token);
    setUser(res.data.user);
  };

  const signup = async (email, password, name) => {
    const res = await axios.post(`${API}/auth/signup`, { email, password, name });
    localStorage.setItem('stylo_token', res.data.access_token);
    setToken(res.data.access_token);
    setUser(res.data.user);
  };

  const logout = () => {
    localStorage.removeItem('stylo_token');
    setToken(null);
    setUser(null);
  };

  return { user, token, loading, login, signup, logout };
};

// API helper
const api = async (method, endpoint, data = null, token = null) => {
  const config = { method, url: `${API}${endpoint}`, headers: token ? { Authorization: `Bearer ${token}` } : {} };
  if (data) config.data = data;
  return axios(config);
};

// Auth Page
const AuthPage = ({ onLogin, onSignup }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [show, setShow] = useState(false);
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
    }
    setLoading(false);
  };

  return (
    <div className="auth-page">
      <div className="auth-box">
        <Link to="/" className="auth-logo"><Sparkles />Stylo AI</Link>
        <h1>{isLogin ? 'Welcome back' : 'Create account'}</h1>
        <p>{isLogin ? 'Sign in to continue' : 'Start styling today'}</p>
        <form onSubmit={handleSubmit}>
          {error && <div className="error-msg"><AlertCircle size={14} />{error}</div>}
          {!isLogin && <input type="text" placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />}
          <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
          <div className="pass-field">
            <input type={show ? 'text' : 'password'} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
            <button type="button" onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          <button type="submit" className="btn primary full" disabled={loading}>
            {loading ? <Loader2 className="spin" size={18} /> : (isLogin ? 'Sign In' : 'Sign Up')}
          </button>
        </form>
        <p className="switch">{isLogin ? "Don't have an account?" : "Have an account?"} 
          <button onClick={() => setIsLogin(!isLogin)}>{isLogin ? 'Sign up' : 'Sign in'}</button>
        </p>
      </div>
    </div>
  );
};

// Landing
const Landing = ({ user }) => {
  const navigate = useNavigate();
  const features = [
    { icon: <Camera size={24} />, title: "Virtual Try-On", desc: "See yourself in any outfit instantly" },
    { icon: <Sparkles size={24} />, title: "AI Styling", desc: "Personalized outfit recommendations" },
    { icon: <ShoppingBag size={24} />, title: "Smart Wardrobe", desc: "AI organizes & suggests from your closet" },
    { icon: <Search size={24} />, title: "Shop Similar", desc: "Find & buy items from any outfit" },
    { icon: <Star size={24} />, title: "Steal the Look", desc: "Recreate celebrity styles" },
    { icon: <MessageCircle size={24} />, title: "AI Stylist", desc: "Chat with your personal stylist" }
  ];

  return (
    <div className="landing">
      <nav>
        <Link to="/" className="logo"><Sparkles size={22} />Stylo AI</Link>
        <div className="nav-right">
          <a href="#features">Features</a>
          <button className="btn primary" onClick={() => navigate(user ? '/app' : '/auth')}>
            {user ? 'Open App' : 'Get Started'} <ArrowRight size={16} />
          </button>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-text">
          <span className="badge"><Sparkles size={14} />AI-Powered Fashion</span>
          <h1>Your Personal<br /><span>AI Stylist</span></h1>
          <p>Upload photos, get styled outfits, shop similar items, and build your perfect wardrobe.</p>
          <button className="btn primary lg" onClick={() => navigate(user ? '/app' : '/auth')}>
            <Wand2 size={18} />{user ? 'Open App' : 'Start Free'}
          </button>
        </div>
        <div className="hero-img">
          <img src="https://images.unsplash.com/photo-1551232864-3f0890e580d9?w=400&q=80" alt="" />
        </div>
      </section>

      <section id="features" className="features">
        <h2>Everything You Need</h2>
        <div className="feature-grid">
          {features.map((f, i) => (
            <div key={i} className="feature-card">
              <div className="icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="cta">
        <h2>Ready to transform your style?</h2>
        <button className="btn primary lg" onClick={() => navigate(user ? '/app' : '/auth')}>
          <Sparkles size={18} />Get Started Free
        </button>
      </section>

      <footer>
        <div className="logo"><Sparkles size={18} />Stylo AI</div>
        <p>AI-powered personal fashion assistant</p>
      </footer>
    </div>
  );
};

// Main App
const MainApp = ({ user, token, onLogout }) => {
  const [tab, setTab] = useState('tryon');
  const [loading, setLoading] = useState(false);
  const [loadMsg, setLoadMsg] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [userImg, setUserImg] = useState(null);
  const [userPreview, setUserPreview] = useState(null);
  const [garmentImg, setGarmentImg] = useState(null);
  const [garmentPreview, setGarmentPreview] = useState(null);
  const [result, setResult] = useState(null);

  const [occasion, setOccasion] = useState('');
  const [prompt, setPrompt] = useState('');
  const [changeBg, setChangeBg] = useState(false);

  const [wardrobe, setWardrobe] = useState([]);
  const [itemName, setItemName] = useState('');
  const [itemCat, setItemCat] = useState('top');
  const [outfitSuggestions, setOutfitSuggestions] = useState(null);

  const [products, setProducts] = useState(null);
  const [chat, setChat] = useState([]);
  const [chatInput, setChatInput] = useState('');

  const [editMode, setEditMode] = useState(false);
  const [editArea, setEditArea] = useState('top');

  const userRef = useRef(null);
  const garmentRef = useRef(null);
  const chatRef = useRef(null);

  useEffect(() => { loadWardrobe(); loadChat(); }, []);
  useEffect(() => { chatRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chat]);

  const handleUpload = (e, type) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const b64 = reader.result.split(',')[1];
        if (type === 'user') { setUserImg(b64); setUserPreview(reader.result); }
        else { setGarmentImg(b64); setGarmentPreview(reader.result); }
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
            const b64 = reader.result.split(',')[1];
            if (!userImg) { setUserImg(b64); setUserPreview(reader.result); }
            else { setGarmentImg(b64); setGarmentPreview(reader.result); }
          };
          reader.readAsDataURL(file);
        }
      }
    }
  }, [userImg]);

  useEffect(() => {
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [handlePaste]);

  const loadWardrobe = async () => {
    try {
      const res = await api('get', '/wardrobe', null, token);
      setWardrobe(res.data || []);
    } catch (e) { console.error(e); }
  };

  const loadChat = async () => {
    try {
      const res = await api('get', '/stylist/history', null, token);
      if (res.data.messages) setChat(res.data.messages.slice(-30));
    } catch (e) { console.error(e); }
  };

  const generateOutfit = async () => {
    if (!userImg) return setError('Upload your photo');
    if (!occasion) return setError('Select an occasion');
    setLoading(true); setLoadMsg('Creating your outfit...'); setResult(null);
    try {
      const res = await api('post', '/outfit/generate', { user_image: userImg, occasion, text_prompt: prompt, change_background: changeBg }, token);
      setResult(res.data.generated_image);
    } catch (e) { setError(e.response?.data?.detail || 'Failed'); }
    setLoading(false); setLoadMsg('');
  };

  const editOutfit = async () => {
    if (!result) return;
    setLoading(true); setLoadMsg('Editing...');
    try {
      const res = await api('post', '/outfit/edit', { user_image: userImg, generated_image: result.split(',')[1], edit_area: editArea, new_prompt: prompt }, token);
      setResult(res.data.generated_image);
    } catch (e) { setError('Edit failed'); }
    setLoading(false); setLoadMsg(''); setEditMode(false);
  };

  const tryOnGarment = async () => {
    if (!userImg || !garmentImg) return setError('Upload both images');
    setLoading(true); setLoadMsg('Fitting garment...');
    try {
      const res = await api('post', '/tryon/garment', { user_image: userImg, garment_image: garmentImg, add_accessories: !!prompt, accessories_prompt: prompt, change_background: changeBg }, token);
      setResult(res.data.generated_image);
    } catch (e) { setError('Failed'); }
    setLoading(false); setLoadMsg('');
  };

  const stealLook = async () => {
    if (!userImg || !garmentImg) return setError('Upload both images');
    setLoading(true); setLoadMsg('Recreating look...');
    try {
      const res = await api('post', '/steal-look', { user_image: userImg, celebrity_image: garmentImg, budget: prompt }, token);
      setResult(res.data.generated_image);
      if (res.data.similar_products) setProducts({ items: res.data.similar_products });
    } catch (e) { setError('Failed'); }
    setLoading(false); setLoadMsg('');
  };

  const findSimilar = async (img = null) => {
    const searchImg = img || (result ? result.split(',')[1] : garmentImg || userImg);
    if (!searchImg) return setError('No image');
    setLoading(true); setLoadMsg('Finding products...');
    try {
      const res = await api('post', '/products/find-similar', { image: searchImg, item_type: 'all' }, token);
      setProducts(res.data);
      setTab('similar');
    } catch (e) { setError('Search failed'); }
    setLoading(false); setLoadMsg('');
  };

  const addToWardrobe = async () => {
    if (!garmentImg || !itemName) return setError('Add name and photo');
    setLoading(true); setLoadMsg('Analyzing item...');
    try {
      await api('post', '/wardrobe/add', { name: itemName, category: itemCat, image: garmentImg }, token);
      loadWardrobe();
      setItemName(''); setGarmentImg(null); setGarmentPreview(null);
      setSuccess('Added!');
      setTimeout(() => setSuccess(null), 2000);
    } catch (e) { setError('Failed to add'); }
    setLoading(false); setLoadMsg('');
  };

  const deleteItem = async (id) => {
    try { await api('delete', `/wardrobe/${id}`, null, token); loadWardrobe(); } catch (e) {}
  };

  const getOutfits = async () => {
    if (!occasion) return setError('Tell me where you\'re going');
    setLoading(true); setLoadMsg('Creating outfits...');
    try {
      const res = await api('post', '/wardrobe/style', { occasion, specific_request: prompt }, token);
      setOutfitSuggestions(res.data);
    } catch (e) { setError('Failed'); }
    setLoading(false); setLoadMsg('');
  };

  const tryWardrobeOutfit = async (ids) => {
    if (!userImg) return setError('Upload your photo');
    setLoading(true); setLoadMsg('Creating look...');
    try {
      const res = await api('post', '/wardrobe/tryon', { user_image: userImg, item_ids: ids }, token);
      setResult(res.data.generated_image);
    } catch (e) { setError('Failed'); }
    setLoading(false); setLoadMsg('');
  };

  const sendChat = async () => {
    if (!chatInput.trim()) return;
    const msg = { role: 'user', content: chatInput };
    setChat(prev => [...prev, msg]);
    setChatInput('');
    setLoading(true);
    try {
      const res = await api('post', '/stylist/chat', { messages: [...chat, msg] }, token);
      setChat(prev => [...prev, { role: 'assistant', content: res.data.response }]);
    } catch (e) { setChat(prev => [...prev, { role: 'assistant', content: 'Sorry, try again.' }]); }
    setLoading(false);
  };

  const clearAll = () => {
    setUserImg(null); setUserPreview(null);
    setGarmentImg(null); setGarmentPreview(null);
    setResult(null); setPrompt(''); setOccasion('');
    setOutfitSuggestions(null); setProducts(null); setEditMode(false);
  };

  const occasions = ['Casual', 'Office', 'Party', 'Date', 'Wedding', 'Beach', 'Gym', 'Travel', 'Interview', 'Brunch'];

  const tabs = [
    { id: 'tryon', label: 'Try On', icon: <Camera size={16} /> },
    { id: 'garment', label: 'Garment', icon: <Shirt size={16} /> },
    { id: 'steal', label: 'Steal Look', icon: <Star size={16} /> },
    { id: 'similar', label: 'Find Similar', icon: <Search size={16} /> },
    { id: 'wardrobe', label: 'Wardrobe', icon: <ShoppingBag size={16} /> },
    { id: 'chat', label: 'Stylist', icon: <MessageCircle size={16} /> },
  ];

  return (
    <div className="app">
      <header>
        <Link to="/" className="logo sm"><Sparkles size={18} />Stylo AI</Link>
        <nav className="tabs">
          {tabs.map(t => (
            <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
              {t.icon}<span>{t.label}</span>
            </button>
          ))}
        </nav>
        <div className="user-area">
          <span>{user?.name}</span>
          <button onClick={onLogout} className="icon-btn"><LogOut size={16} /></button>
        </div>
      </header>

      <main>
        {error && <div className="toast error"><AlertCircle size={14} />{error}<button onClick={() => setError(null)}><X size={14} /></button></div>}
        {success && <div className="toast success"><Check size={14} />{success}</div>}
        {loading && <div className="loader"><div className="loader-box"><Loader2 className="spin" size={28} /><p>{loadMsg}</p></div></div>}

        {/* TRY ON */}
        {tab === 'tryon' && (
          <div className="content">
            <div className="page-header"><h2>Virtual Try-On</h2><p>Upload photo, select occasion, get styled</p></div>
            <div className="grid-2">
              <div className="panel">
                <div className={`upload ${userPreview ? 'has' : ''}`} onClick={() => userRef.current?.click()}>
                  {userPreview ? <img src={userPreview} alt="" /> : <><Upload size={32} /><span>Upload Photo</span><small>or paste from clipboard</small></>}
                  <input ref={userRef} type="file" accept="image/*" onChange={e => handleUpload(e, 'user')} hidden />
                </div>
                <div className="field"><label>Occasion</label>
                  <div className="tags">{occasions.map(o => <button key={o} className={`tag ${occasion === o ? 'sel' : ''}`} onClick={() => setOccasion(o)}>{o}</button>)}</div>
                </div>
                <div className="field"><label>Style request (optional)</label>
                  <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="e.g., elegant black dress, add gold accessories..." rows={2} />
                </div>
                <label className="check"><input type="checkbox" checked={changeBg} onChange={e => setChangeBg(e.target.checked)} />Change background</label>
                <div className="btns">
                  <button className="btn primary" onClick={generateOutfit}><Wand2 size={16} />Generate</button>
                  <button className="btn" onClick={clearAll}><RefreshCw size={16} />Clear</button>
                </div>
              </div>
              <div className="panel">
                <h3>Result</h3>
                <div className={`result ${result ? 'has' : ''}`}>
                  {result ? <img src={result} alt="" /> : <div className="empty"><Image size={40} /><span>Your styled look</span></div>}
                </div>
                {result && (
                  <div className="result-actions">
                    <button className="btn sm" onClick={generateOutfit}><RefreshCw size={14} />New</button>
                    <button className="btn sm" onClick={() => setEditMode(!editMode)}><Edit3 size={14} />Edit</button>
                    <button className="btn sm" onClick={() => findSimilar()}><Search size={14} />Shop</button>
                  </div>
                )}
                {editMode && result && (
                  <div className="edit-bar">
                    <select value={editArea} onChange={e => setEditArea(e.target.value)}>
                      <option value="top">Top</option>
                      <option value="bottom">Bottom</option>
                      <option value="shoes">Shoes</option>
                      <option value="accessories">Accessories</option>
                    </select>
                    <input placeholder="New style..." value={prompt} onChange={e => setPrompt(e.target.value)} />
                    <button className="btn primary sm" onClick={editOutfit}><Wand2 size={14} /></button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* GARMENT */}
        {tab === 'garment' && (
          <div className="content">
            <div className="page-header"><h2>Try Specific Garment</h2><p>See how any garment looks on you</p></div>
            <div className="grid-3">
              <div className="panel">
                <h3>Your Photo</h3>
                <div className={`upload ${userPreview ? 'has' : ''}`} onClick={() => userRef.current?.click()}>
                  {userPreview ? <img src={userPreview} alt="" /> : <><User size={28} /><span>Upload</span></>}
                  <input ref={userRef} type="file" accept="image/*" onChange={e => handleUpload(e, 'user')} hidden />
                </div>
              </div>
              <div className="panel">
                <h3>Garment</h3>
                <div className={`upload ${garmentPreview ? 'has' : ''}`} onClick={() => garmentRef.current?.click()}>
                  {garmentPreview ? <img src={garmentPreview} alt="" /> : <><Shirt size={28} /><span>Upload</span></>}
                  <input ref={garmentRef} type="file" accept="image/*" onChange={e => handleUpload(e, 'garment')} hidden />
                </div>
                <input placeholder="Add accessories? (optional)" value={prompt} onChange={e => setPrompt(e.target.value)} />
              </div>
              <div className="panel">
                <h3>Result</h3>
                <div className={`result ${result ? 'has' : ''}`}>
                  {result ? <img src={result} alt="" /> : <div className="empty"><Image size={32} /><span>Result</span></div>}
                </div>
              </div>
            </div>
            <div className="btns center">
              <button className="btn primary" onClick={tryOnGarment}><Wand2 size={16} />Try On</button>
              {result && <button className="btn" onClick={() => findSimilar()}><Search size={16} />Find Similar</button>}
            </div>
          </div>
        )}

        {/* STEAL LOOK */}
        {tab === 'steal' && (
          <div className="content">
            <div className="page-header"><h2>Steal the Look</h2><p>Recreate any style on yourself</p></div>
            <div className="grid-3">
              <div className="panel">
                <h3>Your Photo</h3>
                <div className={`upload ${userPreview ? 'has' : ''}`} onClick={() => userRef.current?.click()}>
                  {userPreview ? <img src={userPreview} alt="" /> : <><User size={28} /><span>Upload</span></>}
                  <input ref={userRef} type="file" accept="image/*" onChange={e => handleUpload(e, 'user')} hidden />
                </div>
              </div>
              <div className="panel">
                <h3>Inspiration</h3>
                <div className={`upload ${garmentPreview ? 'has' : ''}`} onClick={() => garmentRef.current?.click()}>
                  {garmentPreview ? <img src={garmentPreview} alt="" /> : <><Star size={28} /><span>Celebrity/Inspo</span></>}
                  <input ref={garmentRef} type="file" accept="image/*" onChange={e => handleUpload(e, 'garment')} hidden />
                </div>
              </div>
              <div className="panel">
                <h3>Your Look</h3>
                <div className={`result ${result ? 'has' : ''}`}>
                  {result ? <img src={result} alt="" /> : <div className="empty"><Sparkles size={32} /><span>Result</span></div>}
                </div>
              </div>
            </div>
            <div className="btns center">
              <button className="btn primary" onClick={stealLook}><Star size={16} />Steal Look</button>
              {result && <button className="btn" onClick={() => findSimilar()}><Search size={16} />Shop Similar</button>}
            </div>
          </div>
        )}

        {/* FIND SIMILAR */}
        {tab === 'similar' && (
          <div className="content">
            <div className="page-header"><h2>Find Similar Products</h2><p>Shop items from any outfit</p></div>
            <div className="similar-layout">
              <div className="panel search-panel">
                <div className={`upload ${result || garmentPreview ? 'has' : ''}`} onClick={() => garmentRef.current?.click()}>
                  {result ? <img src={result} alt="" /> : garmentPreview ? <img src={garmentPreview} alt="" /> : <><Search size={28} /><span>Upload outfit</span></>}
                  <input ref={garmentRef} type="file" accept="image/*" onChange={e => handleUpload(e, 'garment')} hidden />
                </div>
                <button className="btn primary full" onClick={() => findSimilar(garmentImg)}><Search size={16} />Find Products</button>
              </div>
              {products && products.items?.length > 0 && (
                <div className="products-area">
                  {products.style_summary && <p className="style-sum">{products.style_summary}</p>}
                  <div className="products-grid">
                    {products.items.map((p, i) => (
                      <div key={i} className="product-card">
                        <div className="product-top">
                          <h4>{p.name}</h4>
                          <span className="cat">{p.category}</span>
                        </div>
                        <p className="desc">{p.description}</p>
                        {p.keywords && <div className="keywords">{p.keywords.slice(0, 3).map((k, j) => <span key={j}>{k}</span>)}</div>}
                        {p.price_estimate && <p className="price">{p.price_estimate}</p>}
                        {p.shop_links && (
                          <div className="shop-links">
                            {Object.entries(p.shop_links).slice(0, 4).map(([store, url]) => (
                              <a key={store} href={url} target="_blank" rel="noopener noreferrer">{store}<ExternalLink size={10} /></a>
                            ))}
                          </div>
                        )}
                        {p.shop_links?.Google && (
                          <a href={p.shop_links.Google} target="_blank" rel="noopener noreferrer" className="btn primary sm full">
                            Shop Now<ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* WARDROBE */}
        {tab === 'wardrobe' && (
          <div className="content">
            <div className="page-header"><h2>My Wardrobe</h2><p>Add clothes & get AI outfit suggestions</p></div>
            <div className="panel">
              <h3>Add Item</h3>
              <div className="add-row">
                <div className={`upload sm ${garmentPreview ? 'has' : ''}`} onClick={() => garmentRef.current?.click()}>
                  {garmentPreview ? <img src={garmentPreview} alt="" /> : <><Plus size={20} /><span>Photo</span></>}
                  <input ref={garmentRef} type="file" accept="image/*" onChange={e => handleUpload(e, 'garment')} hidden />
                </div>
                <div className="add-fields">
                  <input placeholder="Item name" value={itemName} onChange={e => setItemName(e.target.value)} />
                  <select value={itemCat} onChange={e => setItemCat(e.target.value)}>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                    <option value="dress">Dress</option>
                    <option value="outerwear">Outerwear</option>
                    <option value="shoes">Shoes</option>
                    <option value="accessory">Accessory</option>
                  </select>
                  <button className="btn primary" onClick={addToWardrobe}><Plus size={14} />Add</button>
                </div>
              </div>
              <small>AI automatically identifies what it is</small>
            </div>

            <div className="panel">
              <h3>Items ({wardrobe.length})</h3>
              {wardrobe.length === 0 ? (
                <div className="empty-state"><ShoppingBag size={40} /><p>No items yet</p></div>
              ) : (
                <div className="wardrobe-grid">
                  {wardrobe.map(item => (
                    <div key={item.id} className="wardrobe-item">
                      <img src={`data:image/png;base64,${item.image}`} alt="" />
                      <div className="info">
                        <span className="name">{item.name}</span>
                        <span className="meta">{item.ai_analysis?.category || item.category}</span>
                        {item.ai_analysis?.primary_color && <span className="color">{item.ai_analysis.primary_color}</span>}
                      </div>
                      <button className="del" onClick={() => deleteItem(item.id)}><Trash2 size={12} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {wardrobe.length > 0 && (
              <div className="panel">
                <h3>Get Outfit Ideas</h3>
                <div className="field"><label>Where are you going?</label>
                  <div className="tags">{occasions.map(o => <button key={o} className={`tag ${occasion === o ? 'sel' : ''}`} onClick={() => setOccasion(o)}>{o}</button>)}</div>
                </div>
                <input placeholder="Any specific request..." value={prompt} onChange={e => setPrompt(e.target.value)} />
                <button className="btn primary" onClick={getOutfits} disabled={!occasion}><Wand2 size={16} />Get Ideas</button>

                {outfitSuggestions?.outfits?.length > 0 && (
                  <div className="outfit-results">
                    {outfitSuggestions.outfits.map((o, i) => (
                      <div key={i} className="outfit-card">
                        <h4>{o.name}</h4>
                        <div className="outfit-items">{o.items?.map((it, j) => <span key={j} className="pill">{it.name}</span>)}</div>
                        <p className="why">{o.why}</p>
                        <p className="tip">{o.tip}</p>
                        <button className="btn sm" onClick={() => tryWardrobeOutfit(o.item_ids)}><Camera size={12} />Try On</button>
                      </div>
                    ))}
                    {outfitSuggestions.missing?.length > 0 && <p className="missing">Consider adding: {outfitSuggestions.missing.join(', ')}</p>}
                  </div>
                )}
                {outfitSuggestions && !outfitSuggestions.outfits?.length && <p className="advice">{outfitSuggestions.advice || outfitSuggestions.message}</p>}

                {outfitSuggestions && (
                  <div className="try-section">
                    <h4>Try On</h4>
                    <div className="try-row">
                      <div className={`upload ${userPreview ? 'has' : ''}`} onClick={() => userRef.current?.click()}>
                        {userPreview ? <img src={userPreview} alt="" /> : <><Upload size={24} /><span>Your Photo</span></>}
                        <input ref={userRef} type="file" accept="image/*" onChange={e => handleUpload(e, 'user')} hidden />
                      </div>
                      <div className={`result ${result ? 'has' : ''}`}>
                        {result ? <img src={result} alt="" /> : <div className="empty"><Image size={28} /><span>Result</span></div>}
                      </div>
                    </div>
                    {result && <div className="result-actions"><button className="btn sm" onClick={() => findSimilar()}><Search size={14} />Shop Similar</button></div>}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* CHAT */}
        {tab === 'chat' && (
          <div className="content chat-content">
            <div className="page-header"><h2>AI Stylist</h2><p>Your personal fashion advisor</p></div>
            <div className="chat-box">
              <div className="messages">
                {chat.length === 0 ? (
                  <div className="chat-welcome">
                    <Sparkles size={32} />
                    <h3>Hey! I'm your stylist</h3>
                    <p>Ask me anything about fashion</p>
                    <div className="suggestions">
                      <button onClick={() => setChatInput("What should I wear today?")}>What to wear?</button>
                      <button onClick={() => setChatInput("Help me plan outfits for a trip")}>Trip outfits</button>
                      <button onClick={() => setChatInput("What colors suit me?")}>Best colors</button>
                    </div>
                  </div>
                ) : chat.map((m, i) => (
                  <div key={i} className={`msg ${m.role}`}>
                    {m.role === 'assistant' && <Sparkles size={14} />}
                    <p>{m.content}</p>
                  </div>
                ))}
                <div ref={chatRef} />
              </div>
              <div className="chat-input">
                <input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyPress={e => e.key === 'Enter' && sendChat()} placeholder="Ask anything..." />
                <button onClick={sendChat} disabled={!chatInput.trim()}><Send size={16} /></button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

// Router
function App() {
  const { user, token, loading, login, signup, logout } = useAuth();
  if (loading) return <div className="init-loader"><Sparkles className="spin" size={32} /></div>;
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing user={user} />} />
        <Route path="/auth" element={user ? <Navigate to="/app" /> : <AuthPage onLogin={login} onSignup={signup} />} />
        <Route path="/app" element={user ? <MainApp user={user} token={token} onLogout={logout} /> : <Navigate to="/auth" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
