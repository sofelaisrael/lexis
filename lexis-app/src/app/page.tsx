'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { Plus, FileText, Users, LogOut } from 'lucide-react';

function DashboardContent() {
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const router = useRouter();

  const { data: user, isLoading: userLoading, error: userError } = trpc.auth.me.useQuery(undefined, {
    retry: false,
  });

  const { data: documents, isLoading: docsLoading, refetch: refetchDocs } = trpc.document.list.useQuery(undefined, {
    enabled: !!user,
  });

  const createDocMutation = trpc.document.create.useMutation();

  const handleCreateDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim()) {
      createDocMutation.mutate({ title: newTitle }, {
        onSuccess: () => {
          setIsCreating(false);
          setNewTitle('');
          refetchDocs();
        },
      });
    }
  };

  useEffect(() => {
    if (!userLoading && (userError || !localStorage.getItem('token'))) {
      router.push('/login');
    }
  }, [user, userLoading, userError, router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/login');
  };

  if (userLoading || docsLoading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 justify-between items-center">
            <h1 className="text-xl font-bold text-indigo-600">LEXIS Sync</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">{user.name || user.email}</span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Documents</h2>
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 rounded-md bg-indigo-600 py-2 px-4 text-white hover:bg-indigo-700"
          >
            <Plus size={20} />
            New Document
          </button>
        </div>

        {isCreating && (
          <div className="mb-8 rounded-lg bg-white p-6 shadow-sm border border-gray-200">
            <h3 className="text-lg font-medium mb-4">Create New Document</h3>
            <form onSubmit={handleCreateDoc} className="flex gap-4">
              <input
                type="text"
                placeholder="Document Title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="flex-1 rounded-md border border-gray-300 p-2"
                autoFocus
              />
              <button
                type="submit"
                disabled={createDocMutation.isPending}
                className="rounded-md bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
              >
                {createDocMutation.isPending ? 'Creating...' : 'Create'}
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded-md bg-gray-200 px-4 py-2 text-gray-700"
              >
                Cancel
              </button>
            </form>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {documents?.map((doc) => (
            <div
              key={doc.id}
              onClick={() => router.push(`/documents/${doc.id}`)}
              className="group cursor-pointer rounded-lg bg-white p-6 shadow-sm border border-gray-200 transition-all hover:shadow-md hover:border-indigo-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="rounded-full bg-indigo-100 p-2 text-indigo-600">
                  <FileText size={24} />
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <Users size={14} />
                  {doc.collaborators.length + 1} Orgs
                </div>
              </div>
              <h3 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600">
                {doc.title}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Owned by {doc.owner.name || doc.owner.email}
              </p>
              <div className="mt-4 flex items-center justify-between">
                <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                  doc.status === 'FINAL' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                }`}>
                  {doc.status}
                </span>
                <span className="text-xs text-gray-400">
                  {new Date(doc.updatedAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}

          {documents?.length === 0 && !isCreating && (
            <div className="col-span-full py-12 text-center text-gray-500">
              No documents found. Create one to get started!
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function Dashboard() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
