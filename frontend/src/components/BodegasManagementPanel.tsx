'use client';

import { useState, useEffect } from 'react';
import { useRole } from '@/context/RoleContext';
import { Warehouse, Plus, Edit2, Trash2, X, Loader2, Users, MapPin, Phone, Package } from 'lucide-react';
import { Bodega } from '@/lib/types';

export default function BodegasManagementPanel() {
  const { user: currentUser } = useRole();
  const [bodegas, setBodegas] = useState<Bodega[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingBodega, setEditingBodega] = useState<Bodega | null>(null);
  const [formData, setFormData] = useState({ nombre: '', direccion: '', telefono: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadBodegas = async () => {
    try {
      const token = localStorage.getItem('sandav_token');
      const res = await fetch('/api/bodegas', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setBodegas(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Error loading bodegas:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBodegas();
  }, []);

  const handleCreate = async () => {
    if (!formData.nombre) {
      setError('El nombre es requerido');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const token = localStorage.getItem('sandav_token');
      const res = await fetch('/api/bodegas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setShowForm(false);
        setFormData({ nombre: '', direccion: '', telefono: '' });
        loadBodegas();
      } else {
        const err = await res.json();
        setError(err.error || 'Error al crear bodega');
      }
    } catch {
      setError('Error de red');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingBodega) return;
    setSaving(true);
    setError('');
    try {
      const token = localStorage.getItem('sandav_token');
      const res = await fetch('/api/bodegas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: editingBodega.id, ...formData }),
      });
      if (res.ok) {
        setEditingBodega(null);
        setShowForm(false);
        setFormData({ nombre: '', direccion: '', telefono: '' });
        loadBodegas();
      } else {
        const err = await res.json();
        setError(err.error || 'Error al actualizar');
      }
    } catch {
      setError('Error de red');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (bodega: Bodega) => {
    try {
      const token = localStorage.getItem('sandav_token');
      await fetch('/api/bodegas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: bodega.id, activo: !bodega.activo }),
      });
      loadBodegas();
    } catch (e) {
      console.error('Error toggling bodega:', e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta bodega?')) return;
    try {
      const token = localStorage.getItem('sandav_token');
      const res = await fetch(`/api/bodegas/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        loadBodegas();
      } else {
        const err = await res.json();
        alert(err.error || 'Error al eliminar');
      }
    } catch (e) {
      console.error('Error deleting bodega:', e);
    }
  };

  const startEdit = (bodega: Bodega) => {
    setEditingBodega(bodega);
    setFormData({
      nombre: bodega.nombre,
      direccion: bodega.direccion || '',
      telefono: bodega.telefono || '',
    });
    setShowForm(true);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingBodega(null);
    setFormData({ nombre: '', direccion: '', telefono: '' });
    setError('');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-2xl font-black dark:text-white">Gestión de Bodegas</h4>
          <p className="text-sm text-zinc-500 mt-1">Administra las bodegas y asigna vendedores.</p>
        </div>
        <button
          onClick={() => { cancelForm(); setShowForm(true); }}
          className="px-6 py-3 bg-primary text-white font-black rounded-xl text-xs uppercase tracking-widest hover:opacity-90 transition-all flex items-center gap-2"
        >
          <Warehouse className="w-4 h-4" />
          Nueva Bodega
        </button>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-zinc-900/50 p-8 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xl">
          <h5 className="text-lg font-black dark:text-white mb-6">
            {editingBodega ? 'Editar Bodega' : 'Crear Nueva Bodega'}
          </h5>
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 p-4 rounded-xl text-sm font-bold mb-4">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-zinc-500 block mb-2">Nombre</label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="w-full p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold"
                placeholder="Ej: Bodega Centro"
              />
            </div>
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-zinc-500 block mb-2">Dirección</label>
              <input
                type="text"
                value={formData.direccion}
                onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                className="w-full p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold"
                placeholder="Ej: Av. Principal 123"
              />
            </div>
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-zinc-500 block mb-2">Teléfono</label>
              <input
                type="text"
                value={formData.telefono}
                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                className="w-full p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold"
                placeholder="Ej: 0991234567"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button
              onClick={editingBodega ? handleUpdate : handleCreate}
              disabled={saving}
              className="px-6 py-3 bg-primary text-white font-black rounded-xl text-xs uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {editingBodega ? 'Guardar Cambios' : 'Crear Bodega'}
            </button>
            <button
              onClick={cancelForm}
              className="px-6 py-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-zinc-900/50 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-zinc-50 dark:bg-zinc-800/50">
              <tr className="text-left text-[10px] font-black uppercase tracking-widest text-zinc-500">
                <th className="px-6 py-4">Nombre</th>
                <th className="px-6 py-4">Dirección</th>
                <th className="px-6 py-4">Teléfono</th>
                <th className="px-6 py-4 text-center">Vendedor Asignado</th>
                <th className="px-6 py-4">Productos</th>
                <th className="px-6 py-4 text-center">Estado</th>
                <th className="px-6 py-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
              {bodegas.map(b => (
                <tr key={b.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/20 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Warehouse className="w-4 h-4 text-primary" />
                      </div>
                      <p className="text-sm font-black text-zinc-900 dark:text-white">{b.nombre}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 text-xs text-zinc-500">
                      {b.direccion && <MapPin className="w-3 h-3" />}
                      {b.direccion || '—'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 text-xs text-zinc-500">
                      {b.telefono && <Phone className="w-3 h-3" />}
                      {b.telefono || '—'}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    {b.users && b.users.length > 0 ? (
                      <span className="px-3 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-600">
                        {b.users[0].nombre}
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-[10px] font-black bg-zinc-100 text-zinc-400">
                        Sin vendedor
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-1 text-xs text-zinc-500">
                      <Package className="w-3 h-3" />
                      {b._count?.stocks || 0}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => handleToggleActive(b)}
                      className={`px-3 py-1 rounded-full text-[10px] font-black uppercase transition-all ${
                        b.activo
                          ? 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'
                          : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'
                      }`}
                    >
                      {b.activo ? 'Activa' : 'Inactiva'}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => startEdit(b)}
                        className="p-2 text-zinc-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {bodegas.length === 0 && (
          <div className="text-center py-12 text-zinc-400">
            <Warehouse className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="font-bold">No hay bodegas registradas</p>
          </div>
        )}
      </div>
    </div>
  );
}
