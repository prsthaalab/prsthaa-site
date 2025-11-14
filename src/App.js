
import React, { useState, useEffect, useRef } from 'react';

// Simple Prsthaa app with uploader and Netlify functions integration
const PRODUCTS = [
  { id: 1, category: 'Customized Notebooks', title: 'A5 Personalized Notebook', price: 12.0, description: 'Softcover A5 notebook — custom photo on cover, 120 lined pages.', images: ['/placeholders/notebook-1.jpg'] },
  { id: 2, category: 'Magnetic Bookmarks', title: 'Set of 4 Magnetic Bookmarks', price: 8.0, description: 'Elegant magnetic bookmarks with custom printable illustrations.', images: ['/placeholders/bookmark-1.jpg'] },
  { id: 3, category: 'Polaroid Prints', title: '4x6 Polaroid Print (single)', price: 3.5, description: 'Premium 4x6 instant-style Polaroid print from your uploaded photo.', images: ['/placeholders/polaroid-1.jpg'] }
];

function useLocalStorage(key, initial) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch (e) {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch(e) {}
  }, [key, state]);
  return [state, setState];
}

function Uploader({ value, onChange }) {
  const dropRef = useRef();
  useEffect(() => {
    const el = dropRef.current;
    if (!el) return;
    const handleDrag = (e) => { e.preventDefault(); e.stopPropagation(); };
    el.addEventListener('dragenter', handleDrag);
    el.addEventListener('dragover', handleDrag);
    el.addEventListener('drop', handleDrag);
    return () => {
      el.removeEventListener('dragenter', handleDrag);
      el.removeEventListener('dragover', handleDrag);
      el.removeEventListener('drop', handleDrag);
    };
  }, []);
  function onFilesPicked(files) {
    const arr = Array.from(files).map((f) => ({ file: f, preview: f.type === 'application/pdf' ? null : URL.createObjectURL(f) }));
    onChange([...(value || []), ...arr]);
  }
  function handleDrop(e) { e.preventDefault(); e.stopPropagation(); const files = e.dataTransfer.files; onFilesPicked(files); }
  function removeIndex(i) { const next = value.filter((_, idx) => idx !== i); onChange(next); }
  return (
    <div>
      <div ref={dropRef} onDrop={handleDrop} style={{border:'2px dashed #e6e2df', padding:18, borderRadius:12, textAlign:'center'}}>
        <p>Drag & drop images or PDFs here — JPG, PNG, PDF. Multiple files allowed.</p>
        <input accept="image/*,.pdf" id="fileInput" type="file" multiple style={{display:'none'}} onChange={(e) => onFilesPicked(e.target.files)} />
        <label htmlFor="fileInput" style={{marginTop:8, display:'inline-block', padding:8, borderRadius:8, background:'#fff'}}>Choose files</label>
      </div>
      {value && value.length > 0 && (
        <div style={{marginTop:12, display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8}}>
          {value.map((v,i) => (
            <div key={i} style={{background:'#fff', padding:8, borderRadius:8}}>
              {v.preview ? <img src={v.preview} alt={v.file.name} style={{height:100, width:'100%', objectFit:'cover', borderRadius:6}} /> : <div style={{height:100,display:'flex',alignItems:'center',justifyContent:'center'}}>PDF: {v.file.name}</div>}
              <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginTop:6}}>
                <div style={{overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{v.file.name}</div>
                <button onClick={() => removeIndex(i)} style={{color:'#e04'}}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState('home');
  const [cart, setCart] = useLocalStorage('prsthaa_cart', []);
  const [selectedProduct, setSelectedProduct] = useState(null);

  function addToCart(product, qty=1, files=[]) { setCart([...cart, { product, qty, files }]); }

  async function placeOrder(name, email, address) {
    // upload files and create order via Netlify functions
    const allPaths = [];
    for (const it of cart) {
      if (it.files && it.files.length) {
        for (const f of it.files) {
          // get signed URL
          const res = await fetch('/.netlify/functions/create-signed-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: f.file.name })
          });
          if (!res.ok) throw new Error('Failed to get upload URL');
          const json = await res.json();
          const uploadUrl = json.uploadUrl;
          const path = json.path;
          const putRes = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': f.file.type || 'application/octet-stream' }, body: f.file });
          if (!putRes.ok) throw new Error('Upload failed');
          allPaths.push(path);
        }
      }
    }
    const orderPayload = {
      customer_name: name, customer_email: email, shipping_address: address,
      items: cart.map(i => ({ id: i.product.id, title: i.product.title, qty: i.qty })),
      file_paths: allPaths, total: cart.reduce((s,i)=>s+i.product.price*i.qty,0)
    };
    const orderRes = await fetch('/.netlify/functions/create-order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(orderPayload) });
    if (!orderRes.ok) throw new Error('Order creation failed');
    const orderJson = await orderRes.json();
    setCart([]);
    setRoute('order-complete');
  }

  return (
    <div>
      <header style={{padding:12, borderBottom:'1px solid #eee'}}>
        <div style={{maxWidth:960, margin:'0 auto', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
          <img src="/logo.jpg" alt="Prsthaa" style={{height:44}} />
          <nav>
            <button onClick={()=>setRoute('home')} style={{marginRight:8}}>Home</button>
            <button onClick={()=>setRoute('shop')} style={{marginRight:8}}>Shop</button>
            <button onClick={()=>setRoute('cart')} style={{marginRight:8}}>Cart</button>
          </nav>
        </div>
      </header>

      {route === 'home' && (
        <main style={{maxWidth:960, margin:'24px auto', padding:12}}>
          <h1 style={{fontSize:34, fontWeight:200}}>Prsthaa</h1>
          <p style={{color:'#666'}}>Personalized stationery & heartfelt keepsakes.</p>
          <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12, marginTop:12}}>
            {PRODUCTS.slice(0,3).map(p => (
              <div key={p.id} style={{background:'#fff', padding:12, borderRadius:8}}>
                <img src={p.images[0]} alt="" style={{height:140, width:'100%', objectFit:'cover', borderRadius:6}} />
                <h4 style={{marginTop:8}}>{p.title}</h4>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:8}}>
                  <div>₹{(p.price*83).toFixed(0)}</div>
                  <button onClick={()=>{ setSelectedProduct(p); setRoute('product'); }}>Customize</button>
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {route === 'shop' && (
        <main style={{maxWidth:960, margin:'24px auto', padding:12}}>
          <h2>Shop</h2>
          <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12}}>
            {PRODUCTS.map(p => (
              <div key={p.id} style={{background:'#fff', padding:12, borderRadius:8}}>
                <img src={p.images[0]} alt="" style={{height:140, width:'100%', objectFit:'cover', borderRadius:6}} />
                <h4 style={{marginTop:8}}>{p.title}</h4>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:8}}>
                  <div>₹{(p.price*83).toFixed(0)}</div>
                  <button onClick={()=>{ setSelectedProduct(p); setRoute('product'); }}>Customize</button>
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {route === 'product' && selectedProduct && (
        <main style={{maxWidth:720, margin:'24px auto', padding:12}}>
          <h2>{selectedProduct.title}</h2>
          <p>{selectedProduct.description}</p>
          <Uploader value={[]} onChange={()=>{}} />
          <div style={{marginTop:12}}>
            <button onClick={()=>{ addToCart(selectedProduct,1,[]); setRoute('cart'); }}>Add to cart</button>
          </div>
        </main>
      )}

      {route === 'cart' && (
        <main style={{maxWidth:720, margin:'24px auto', padding:12}}>
          <h2>Your cart</h2>
          <div style={{marginTop:12}}>
            {cart.length === 0 ? <p>Your cart is empty.</p> : cart.map((it,idx)=>(
              <div key={idx} style={{background:'#fff', padding:8, borderRadius:8, marginBottom:8}}>
                <div style={{display:'flex', justifyContent:'space-between'}}><div>{it.product.title} x {it.qty}</div><div>₹{(it.product.price*it.qty*83).toFixed(0)}</div></div>
              </div>
            ))}
            <div style={{marginTop:12}}>
              <button onClick={()=>setRoute('checkout')}>Checkout</button>
            </div>
          </div>
        </main>
      )}

      {route === 'checkout' && (
        <main style={{maxWidth:720, margin:'24px auto', padding:12}}>
          <h2>Checkout</h2>
          <CheckoutForm onPlace={placeOrder} />
        </main>
      )}

      {route === 'order-complete' && (
        <main style={{maxWidth:720, margin:'24px auto', padding:12, textAlign:'center'}}>
          <h2>Order placed</h2>
          <p>Thanks for your order. We'll email order details soon.</p>
          <button onClick={()=>setRoute('home')}>Back to home</button>
        </main>
      )}

      <footer style={{borderTop:'1px solid #eee', marginTop:24, padding:12, textAlign:'center'}}>© Prsthaa</footer>
    </div>
  );
}

function CheckoutForm({ onPlace }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [addr, setAddr] = useState('');
  return (
    <form onSubmit={(e)=>{ e.preventDefault(); onPlace(name,email,addr); }}>
      <label style={{display:'block', marginBottom:8}}>Name<input value={name} onChange={(e)=>setName(e.target.value)} style={{width:'100%'}} /></label>
      <label style={{display:'block', marginBottom:8}}>Email<input value={email} onChange={(e)=>setEmail(e.target.value)} style={{width:'100%'}} /></label>
      <label style={{display:'block', marginBottom:8}}>Address<input value={addr} onChange={(e)=>setAddr(e.target.value)} style={{width:'100%'}} /></label>
      <button type="submit">Place order</button>
    </form>
  );
}
