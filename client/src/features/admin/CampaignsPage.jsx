import { useCallback, useEffect, useState } from 'react';
import { ImagePlus, Megaphone, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { adminCampaigns } from '../../lib/api.js';
import { Badge, Card, CardHeader, Skeleton } from './dashboard/components/ui.jsx';

const EMPTY = { title: '', eyebrow: '', body: '', placement: 'hero', status: 'draft', imageUrl: '', mobileImageUrl: '', imageAlt: '', ctaLabel: 'Explore collection', ctaUrl: '/shop', startsAt: '', endsAt: '', priority: 0, heroAlignment: 'left', heroTextColor: '#F8F2E6' };
const inputClass = 'h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-800 outline-none focus:border-teal-600 dark:border-white/10 dark:bg-[#101012] dark:text-neutral-200';
const labelClass = 'grid gap-1.5 text-xs font-medium text-neutral-500';
const toLocalInput = (value) => { if (!value) return ''; const date = new Date(value); return Number.isNaN(date.getTime()) ? '' : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const steps = ['Content', 'Images', 'Button & schedule'];

function ImagePreview({ src, label }) {
  const [failed, setFailed] = useState(false);
  return <div className="relative grid h-40 place-items-center overflow-hidden rounded-2xl bg-neutral-100 text-neutral-400 dark:bg-white/5">
    {src && !failed ? <img src={src} alt={label} onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" /> : <div className="flex flex-col items-center gap-2 text-xs"><ImagePlus className="h-6 w-6" />{src ? 'Image preview unavailable' : 'Image preview will appear here'}</div>}
  </div>;
}

export default function CampaignsPage() {
  const [items, setItems] = useState([]); const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null); const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const [activeStep, setActiveStep] = useState(0);
  const [imagePreviews, setImagePreviews] = useState({});
  const load = useCallback(async () => { setLoading(true); try { const result = await adminCampaigns.list(); setItems(result.items || []); setError(''); } catch (e) { setError(e.message); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  function edit(item) {
    setEditing(item.id);
    setForm({ ...EMPTY, ...item, startsAt: toLocalInput(item.startsAt), endsAt: toLocalInput(item.endsAt) });
    setActiveStep(0);
    setImagePreviews({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToStep(index) {
    setActiveStep(index);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function submit(event) {
    event.preventDefault();
    if (!form.title.trim()) { setError('Campaign title is required.'); setMessage(''); goToStep(0); return; }
    setSaving(true); setError(''); setMessage('');
    try {
      const payload = { ...form, priority: Number(form.priority), startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null, endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null };
      if (editing) await adminCampaigns.update(editing, payload); else await adminCampaigns.create(payload);
      setMessage(editing ? 'Campaign updated.' : 'Campaign saved.'); setEditing(null); setForm(EMPTY); setActiveStep(0); setImagePreviews({}); await load();
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  }
  async function remove(item) {
    if (!window.confirm(`Delete “${item.title}”?`)) return;
    try { await adminCampaigns.remove(item.id); setMessage('Campaign deleted.'); await load(); } catch (e) { setError(e.message); }
  }
  async function uploadImage(event, key) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { setError('Campaign images must be 4 MB or smaller.'); return; }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Choose a JPEG, PNG, or WebP image.'); return; }
    setError(''); setMessage('Uploading image…');
    try {
      const dataUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('The image could not be read.')); reader.readAsDataURL(file); });
      setImagePreviews((current) => ({ ...current, [key]: dataUrl }));
      const result = await adminCampaigns.uploadImage(dataUrl);
      setForm((current) => ({ ...current, [key]: result.imageUrl }));
      setImagePreviews((current) => { const next = { ...current }; delete next[key]; return next; });
      setMessage('Image uploaded. Save the campaign to publish this image.');
    } catch (e) { setImagePreviews((current) => { const next = { ...current }; delete next[key]; return next; }); setMessage(''); setError(e.message); }
  }
  return <div className="space-y-6 pb-8">
    <header className="pt-2"><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">Marketing</p><h1 className="mt-1 text-3xl font-semibold tracking-tight text-neutral-950 dark:text-white sm:text-4xl">Advertising campaigns</h1><p className="mt-1.5 max-w-2xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">Publish homepage hero campaigns and announcement banners, schedule when they appear, and send visitors to a product or collection.</p></header>
    {message && <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">{message}</p>}{error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
    <div className="grid gap-5 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.15fr)]">
      <Card className="h-fit p-5 sm:p-6"><CardHeader title={editing ? 'Edit campaign' : 'Create campaign'} subtitle="Images should be compressed WebP or JPEG and hosted on this site or your chosen media service." action={editing ? <button type="button" className="text-xs text-neutral-500" onClick={() => { setEditing(null); setForm(EMPTY); setActiveStep(0); setImagePreviews({}); }}>Cancel</button> : null}/>
        <form onSubmit={submit} className="mt-5 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-neutral-900 dark:text-white">Step {activeStep + 1} of {steps.length}</p><p className="text-xs text-neutral-500 dark:text-neutral-400">{steps[activeStep]}</p></div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-white/10" role="progressbar" aria-label="Campaign form progress" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={activeStep + 1}><div className="h-full rounded-full bg-teal-700 transition-[width] duration-300 dark:bg-teal-300" style={{ width: `${((activeStep + 1) / steps.length) * 100}%` }} /></div>
            <nav aria-label="Campaign form steps" className="mt-3 grid grid-cols-3 gap-1">
              {steps.map((step, index) => <button key={step} type="button" onClick={() => goToStep(index)} aria-current={activeStep === index ? 'step' : undefined} className={`rounded-xl px-2 py-2 text-[11px] font-medium transition sm:text-xs ${activeStep === index ? 'bg-teal-700/10 text-teal-800 dark:bg-teal-300/15 dark:text-teal-300' : 'text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-white/5'}`}><span className="mr-1.5">{index + 1}.</span>{step}</button>)}
            </nav>
          </div>

          {activeStep === 0 && <div className="space-y-4">
            <label className={labelClass}>Campaign title<input required maxLength={120} className={inputClass} value={form.title} onChange={set('title')} placeholder="A new season, thoughtfully made" /></label>
            <div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Placement<select className={inputClass} value={form.placement} onChange={set('placement')}><option value="hero">Homepage hero</option><option value="announcement">Announcement bar</option><option value="home_feature">Homepage feature</option></select></label><label className={labelClass}>Status<select className={inputClass} value={form.status} onChange={set('status')}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label></div>
            {form.placement === 'hero' && <div className="grid gap-4 rounded-2xl border border-neutral-200 p-4 dark:border-white/10 sm:grid-cols-2"><label className={labelClass}>Hero title position<select className={inputClass} value={form.heroAlignment || 'left'} onChange={set('heroAlignment')}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label><label className={labelClass}>Hero text color<span className="flex h-11 items-center gap-3 rounded-xl border border-neutral-200 bg-white px-3 dark:border-white/10 dark:bg-[#101012]"><input type="color" aria-label="Choose hero text color" value={form.heroTextColor || '#F8F2E6'} onChange={set('heroTextColor')} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"/><span className="font-mono text-sm text-neutral-800 dark:text-neutral-200">{(form.heroTextColor || '#F8F2E6').toUpperCase()}</span></span></label><p className="text-[11px] leading-5 text-neutral-400 sm:col-span-2">Alignment and color apply to the hero heading and supporting text. Check contrast against your campaign image before publishing.</p></div>}
            <label className={labelClass}>Eyebrow<input maxLength={100} className={inputClass} value={form.eyebrow || ''} onChange={set('eyebrow')} placeholder="New collection" /></label>
            <label className={labelClass}>Campaign message<textarea maxLength={4000} rows={3} className={`${inputClass} h-auto py-3`} value={form.body || ''} onChange={set('body')} placeholder="Add clear, verified promotional copy." /></label>
          </div>}

          {activeStep === 1 && <div className="space-y-4">
            <div className="space-y-2"><label className={labelClass}>Desktop campaign image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event)=>uploadImage(event, 'imageUrl')} className="block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-neutral-100 file:px-4 file:py-2 file:text-xs file:font-medium dark:file:bg-white/10"/><input className={inputClass} value={form.imageUrl || ''} onChange={set('imageUrl')} placeholder="Or paste an image path: /uploads/campaigns/…" /></label><ImagePreview key={imagePreviews.imageUrl || form.imageUrl || 'desktop-empty'} src={imagePreviews.imageUrl || form.imageUrl} label={form.imageAlt || 'Desktop campaign image'} /></div>
            <div className="space-y-2"><label className={labelClass}>Mobile image (optional)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event)=>uploadImage(event, 'mobileImageUrl')} className="block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-neutral-100 file:px-4 file:py-2 file:text-xs file:font-medium dark:file:bg-white/10"/><input className={inputClass} value={form.mobileImageUrl || ''} onChange={set('mobileImageUrl')} placeholder="Leave blank to use desktop image" /></label><ImagePreview key={imagePreviews.mobileImageUrl || form.mobileImageUrl || imagePreviews.imageUrl || form.imageUrl || 'mobile-empty'} src={imagePreviews.mobileImageUrl || form.mobileImageUrl || imagePreviews.imageUrl || form.imageUrl} label={form.imageAlt || 'Mobile campaign image'} />{!form.mobileImageUrl && form.imageUrl && <p className="text-[11px] text-neutral-400">Mobile placement will use the desktop image.</p>}</div>
            <label className={labelClass}>Image description<input maxLength={200} className={inputClass} value={form.imageAlt || ''} onChange={set('imageAlt')} placeholder="Gold necklace displayed on a dark surface" /></label>
          </div>}

          {activeStep === 2 && <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Button label<input maxLength={60} className={inputClass} value={form.ctaLabel || ''} onChange={set('ctaLabel')} /></label><label className={labelClass}>Button destination<input className={inputClass} value={form.ctaUrl || ''} onChange={set('ctaUrl')} placeholder="/shop" /></label></div>
            <div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Starts at (optional)<input type="datetime-local" className={inputClass} value={form.startsAt || ''} onChange={set('startsAt')} /></label><label className={labelClass}>Ends at (optional)<input type="datetime-local" className={inputClass} value={form.endsAt || ''} onChange={set('endsAt')} /></label></div>
            <label className={labelClass}>Display priority<input type="number" step="1" className={inputClass} value={form.priority ?? 0} onChange={set('priority')} /></label>
          </div>}

          <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-4 dark:border-white/10">
            {activeStep > 0 ? <button type="button" onClick={() => goToStep(activeStep - 1)} className="h-10 rounded-full border border-neutral-200 px-4 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/5">Back</button> : <span />}
            <div className="flex flex-wrap justify-end gap-2">
              {activeStep < steps.length - 1 && <button type="button" onClick={() => goToStep(activeStep + 1)} className="h-11 rounded-full border border-neutral-200 px-5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/5">Continue <span aria-hidden="true">→</span></button>}
              <button type="submit" disabled={saving} className="flex h-11 items-center justify-center gap-2 rounded-full bg-neutral-950 px-5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950">{saving ? 'Saving…' : <><Plus className="h-4 w-4"/>{editing ? 'Save changes' : 'Save campaign'}</>}</button>
            </div>
          </div>
        </form>
      </Card>
      <Card className="overflow-hidden"><div className="border-b border-neutral-100 p-5 dark:border-white/10"><CardHeader title="Campaign library" subtitle="Only published campaigns inside their schedule are shown publicly." action={<button aria-label="Refresh campaigns" onClick={load} className="rounded-full border border-neutral-200 p-2 text-neutral-500 hover:bg-neutral-50 dark:border-white/10 dark:hover:bg-white/5"><RefreshCw className="h-4 w-4"/></button>}/></div>
        {loading ? <div className="space-y-3 p-5">{[0,1,2].map((x)=><Skeleton key={x} className="h-24"/>)}</div> : items.length ? <ul className="divide-y divide-neutral-100 dark:divide-white/10">{items.map((item)=><li key={item.id} className="flex gap-4 p-5"><div className="grid h-16 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-neutral-100 dark:bg-white/5">{item.imageUrl ? <img src={item.imageUrl} alt="" className="h-full w-full object-cover"/> : <Megaphone className="h-5 w-5 text-neutral-400"/>}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="truncate text-sm font-semibold text-neutral-900 dark:text-white">{item.title}</p><Badge tone={item.status === 'published' ? 'success' : 'neutral'}>{item.status}</Badge></div><p className="mt-1 text-xs capitalize text-neutral-500">{item.placement.replace('_',' ')}{item.startsAt ? ` · starts ${new Date(item.startsAt).toLocaleString()}` : ''}</p><div className="mt-3 flex gap-3 text-xs font-medium"><button onClick={()=>edit(item)} className="text-teal-700 hover:underline dark:text-teal-300">Edit</button><button onClick={()=>remove(item)} className="inline-flex items-center gap-1 text-red-600 hover:underline"><Trash2 className="h-3.5 w-3.5"/>Delete</button></div></div></li>)}</ul> : <p className="px-5 py-14 text-center text-sm text-neutral-500">No campaigns yet. Create a draft and preview its image before publishing.</p>}
      </Card>
    </div>
  </div>;
}
