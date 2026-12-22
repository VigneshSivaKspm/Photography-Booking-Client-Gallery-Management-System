import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Copy, Plus, Check } from 'lucide-react';
import { db } from '@/database/db';
import type { PhotographyPackage } from '@/domain/types';
import { PHOTOGRAPHY_CATEGORIES, type PhotographyCategory } from '@/domain/constants';
import { formatINR, uid } from '@/lib/utils';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';

export function PackagesPage() {
  const packages = useLiveQuery(() => db.packages.toArray(), [], []) ?? [];
  const [catFilter, setCatFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Wedding' as PhotographyCategory,
    basePrice: 25000,
    durationHours: 6,
    photographers: 2,
    cinematographers: 0,
    editedImages: 120,
    deliveryDays: 21,
    albumIncluded: false,
    description: '',
  });

  const filtered = packages.filter((p) => catFilter === 'ALL' || p.category === catFilter);

  const duplicatePkg = async (pkg: PhotographyPackage) => {
    await db.packages.add({
      ...pkg,
      id: uid('pkg'),
      code: `${pkg.code}-COPY`,
      name: `${pkg.name} (Copy)`,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    toast.success(`Duplicated "${pkg.name}".`);
  };

  const handleAdd = async () => {
    if (!form.name.trim()) {
      toast.error('Enter a package name.');
      return;
    }
    await db.packages.add({
      id: uid('pkg'),
      code: `PKG-${String(packages.length + 1).padStart(3, '0')}`,
      name: form.name.trim(),
      category: form.category,
      description: form.description || 'Custom photography package.',
      durationHours: form.durationHours,
      photographers: form.photographers,
      cinematographers: form.cinematographers,
      estimatedImages: form.editedImages * 3,
      editedImages: form.editedImages,
      videoDeliverables: form.cinematographers > 0 ? 'Highlight Reel' : 'None',
      albumIncluded: form.albumIncluded,
      albumDetails: form.albumIncluded ? '12x18 Layflat Album (Demo)' : 'Add-on',
      printIncluded: form.albumIncluded,
      printDetails: form.albumIncluded ? '2 Framed Prints' : 'Add-on',
      deliveryDays: form.deliveryDays,
      basePrice: form.basePrice,
      additionalHourRate: Math.round(form.basePrice * 0.08),
      inclusions: [`${form.photographers} Photographer(s)`, `${form.editedImages} Edited Frames`, 'Interactive Client Gallery'],
      exclusions: ['Outstation travel'],
      active: true,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    toast.success(`Package "${form.name}" created.`);
    setModalOpen(false);
    setForm((f) => ({ ...f, name: '', description: '' }));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Photography Packages"
        description="Configurable demonstration service catalogue. Bookings preserve historical package price snapshots."
        actions={
          <>
            <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="h-9 w-48 text-xs">
              <option value="ALL">All Categories</option>
              {PHOTOGRAPHY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Button size="sm" onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Add Package</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((pkg) => (
          <Card key={pkg.id} className="flex flex-col p-4">
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-[10px] text-ink-muted">{pkg.code}</span>
              <StatusBadge status={pkg.category} />
            </div>
            <h3 className="font-editorial mt-2 text-base font-semibold text-ink">{pkg.name}</h3>
            <div className="mt-2 font-heading text-2xl font-bold text-primary dark:text-accent tabular-nums">{formatINR(pkg.basePrice)}</div>
            <div className="text-[11px] text-ink-muted">Demo Price · {pkg.durationHours}h · {pkg.deliveryDays} days delivery</div>
            <div className="mt-3 flex-1 space-y-1.5 border-t border-line pt-3 text-xs text-ink-2">
              <div className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-success" /> {pkg.photographers} Photographer(s){pkg.cinematographers > 0 ? `, ${pkg.cinematographers} Cine` : ''}</div>
              <div className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-success" /> {pkg.editedImages} edited frames (~{pkg.estimatedImages} total)</div>
              <div className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-success" /> {pkg.albumIncluded ? pkg.albumDetails : 'Digital gallery delivery'}</div>
            </div>
            <div className="mt-3 flex justify-end border-t border-line pt-2.5">
              <Button variant="outline" size="sm" onClick={() => duplicatePkg(pkg)}>
                <Copy className="h-3.5 w-3.5" /> Duplicate
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Photography Package" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleAdd}>Save Package</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Label>Package Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as PhotographyCategory })}>{PHOTOGRAPHY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label>Base Demo Price (INR)</Label><Input type="number" value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })} /></div>
          <div><Label>Duration (Hours)</Label><Input type="number" value={form.durationHours} onChange={(e) => setForm({ ...form, durationHours: Number(e.target.value) })} /></div>
          <div><Label>Photographers</Label><Input type="number" value={form.photographers} onChange={(e) => setForm({ ...form, photographers: Number(e.target.value) })} /></div>
          <div><Label>Edited Images</Label><Input type="number" value={form.editedImages} onChange={(e) => setForm({ ...form, editedImages: Number(e.target.value) })} /></div>
          <div><Label>Delivery Days</Label><Input type="number" value={form.deliveryDays} onChange={(e) => setForm({ ...form, deliveryDays: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}
