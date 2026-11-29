import { useCallback, useEffect, useState } from 'react';
import type { SunnahGuideItem } from '../lib/validations/content';

interface UseAdminSunnahOptions {
  isAuthenticated: boolean;
  authFetch: (input: RequestInfo, init?: RequestInit) => Promise<Response>;
  isEn: boolean;
  sunnahGuides: SunnahGuideItem[];
  onDataChanged: () => Promise<void>;
}

interface UseAdminSunnahReturn {
  displayedSourceGuides: SunnahGuideItem[];
  adminSunnahGuides: SunnahGuideItem[] | null;
  loadAdminSunnah: () => Promise<void>;
  editorOpen: boolean;
  editingItem: SunnahGuideItem | null;
  confirmDeleteId: number | null;
  crudMessage: string | null;
  crudError: string | null;
  handleOpenCreate: () => void;
  handleOpenEdit: (item: SunnahGuideItem) => void;
  handleTogglePublish: (item: SunnahGuideItem) => Promise<void>;
  handleDeleteGuide: (id: number) => Promise<void>;
  setEditorOpen: (open: boolean) => void;
  setConfirmDeleteId: (id: number | null) => void;
  showCrudToast: (msg: string) => void;
}

export function useAdminSunnah({
  isAuthenticated,
  authFetch,
  isEn,
  sunnahGuides,
  onDataChanged,
}: UseAdminSunnahOptions): UseAdminSunnahReturn {
  const [adminSunnahGuides, setAdminSunnahGuides] = useState<SunnahGuideItem[] | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SunnahGuideItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [crudMessage, setCrudMessage] = useState<string | null>(null);
  const [crudError, setCrudError] = useState<string | null>(null);

  const loadAdminSunnah = useCallback(async () => {
    if (!isAuthenticated) {
      setAdminSunnahGuides(null);
      return;
    }
    try {
      const res = await authFetch('/api/admin/sunnah');
      if (!res.ok) return;
      const data = (await res.json()) as { sunnahGuides: SunnahGuideItem[] };
      setAdminSunnahGuides(data.sunnahGuides);
    } catch {
      // Fallback gracefully to public guides
    }
  }, [authFetch, isAuthenticated]);

  useEffect(() => {
    void loadAdminSunnah();
  }, [loadAdminSunnah]);

  const displayedSourceGuides =
    isAuthenticated && adminSunnahGuides ? adminSunnahGuides : sunnahGuides;

  const showCrudToast = (msg: string) => {
    setCrudMessage(msg);
    window.setTimeout(() => {
      setCrudMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleOpenCreate = () => {
    setCrudError(null);
    setEditingItem(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (item: SunnahGuideItem) => {
    setCrudError(null);
    setEditingItem(item);
    setEditorOpen(true);
  };

  const handleTogglePublish = async (item: SunnahGuideItem) => {
    setCrudError(null);
    try {
      const res = await authFetch(`/api/admin/sunnah/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: !item.isPublished }),
      });
      if (!res.ok) {
        throw new Error(
          isEn ? 'Failed to update guide status.' : 'Gagal mengubah status panduan.'
        );
      }
      await loadAdminSunnah();
      await onDataChanged();
      showCrudToast(
        !item.isPublished
          ? isEn
            ? 'Guide published.'
            : 'Panduan dipublikasikan.'
          : isEn
          ? 'Guide saved as draft.'
          : 'Panduan dijadikan draf.'
      );
    } catch (err) {
      setCrudError(
        err instanceof Error
          ? err.message
          : isEn
          ? 'Failed to update guide status.'
          : 'Gagal mengubah status panduan.'
      );
    }
  };

  const handleDeleteGuide = async (id: number) => {
    setCrudError(null);
    try {
      const res = await authFetch(`/api/admin/sunnah/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error(isEn ? 'Failed to delete guide.' : 'Gagal menghapus panduan.');
      }
      setConfirmDeleteId(null);
      await loadAdminSunnah();
      await onDataChanged();
      showCrudToast(isEn ? 'Sunnah guide deleted.' : 'Panduan sunnah berhasil dihapus.');
    } catch (err) {
      setCrudError(
        err instanceof Error
          ? err.message
          : isEn
          ? 'Failed to delete guide.'
          : 'Gagal menghapus panduan.'
      );
    }
  };

  return {
    displayedSourceGuides,
    adminSunnahGuides,
    loadAdminSunnah,
    editorOpen,
    editingItem,
    confirmDeleteId,
    crudMessage,
    crudError,
    handleOpenCreate,
    handleOpenEdit,
    handleTogglePublish,
    handleDeleteGuide,
    setEditorOpen,
    setConfirmDeleteId,
    showCrudToast,
  };
}
