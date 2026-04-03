'use client';

import { useParams, useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { useState, useEffect, Suspense } from 'react';
import { ArrowLeft, Edit3, Lock, Eye, EyeOff, Save, Trash2, Plus, Users } from 'lucide-react';

function DocumentDetailContent() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [viewMode, setViewMode] = useState<'INTERNAL' | 'SHARED'>('SHARED');
  const [editingClauseId, setEditingClauseId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [isAddingClause, setIsAddingClause] = useState(false);
  const [newClauseTitle, setNewClauseTitle] = useState('');
  const [newClauseContent, setNewClauseContent] = useState('');
  const [isAddingCollaborator, setIsAddingCollaborator] = useState(false);
  const [newOrgId, setNewOrgId] = useState('');

  const { data: document, isLoading, error, refetch } = trpc.document.get.useQuery({
    id,
    viewMode,
  }, {
    retry: false,
  });

  useEffect(() => {
    if (error?.data?.code === 'FORBIDDEN' && viewMode === 'INTERNAL') {
      setViewMode('SHARED');
    }
  }, [error, viewMode]);

  const updateClauseMutation = trpc.clause.update.useMutation();
  const createClauseMutation = trpc.clause.create.useMutation();
  const deleteClauseMutation = trpc.clause.delete.useMutation();
  const addCollaboratorMutation = trpc.document.addCollaborator.useMutation();

  const handleUpdateClause = (clauseId: string) => {
    updateClauseMutation.mutate({
      id: clauseId,
      content: editContent,
    }, {
      onSuccess: () => {
        setEditingClauseId(null);
        refetch();
      },
    });
  };

  const handleCreateClause = (e: React.FormEvent) => {
    e.preventDefault();
    createClauseMutation.mutate({
      documentId: id,
      title: newClauseTitle,
      content: newClauseContent,
      order: (document?.clauses.length || 0) + 1,
    }, {
      onSuccess: () => {
        setIsAddingClause(false);
        setNewClauseTitle('');
        setNewClauseContent('');
        refetch();
      },
    });
  };

  const handleAddCollaborator = (e: React.FormEvent) => {
    e.preventDefault();
    addCollaboratorMutation.mutate({
      documentId: id,
      organizationId: newOrgId,
    }, {
      onSuccess: () => {
        setIsAddingCollaborator(false);
        setNewOrgId('');
        refetch();
      },
    });
  };

  if (isLoading) return <div className="flex h-screen items-center justify-center">Loading document...</div>;
  if (error) return <div className="flex h-screen items-center justify-center text-red-600">Error: {error.message}</div>;
  if (!document) return null;

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="sticky top-0 z-10 bg-white shadow-sm border-b">
        <div className="mx-auto max-w-5xl px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push('/')} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-lg font-bold text-gray-900">{document.title}</h1>
              <p className="text-xs text-gray-500">Status: {document.status}</p>
            </div>
          </div>

          <div className="flex items-center bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('SHARED')}
              className={`px-3 py-1 text-sm font-medium rounded-md transition-all ${
                viewMode === 'SHARED' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Shared View
            </button>
            <button
              onClick={() => setViewMode('INTERNAL')}
              className={`px-3 py-1 text-sm font-medium rounded-md transition-all ${
                viewMode === 'INTERNAL' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Internal View
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-900">Clauses</h2>
            <button
              onClick={() => setIsAddingClause(true)}
              className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
            >
              <Plus size={16} />
              Add Clause
            </button>
          </div>

          {isAddingClause && (
            <div className="rounded-lg bg-white p-6 shadow-sm border border-indigo-200">
              <h3 className="text-lg font-medium mb-4">New Clause</h3>
              <form onSubmit={handleCreateClause} className="space-y-4">
                <input
                  type="text"
                  placeholder="Clause Title"
                  value={newClauseTitle}
                  onChange={(e) => setNewClauseTitle(e.target.value)}
                  className="w-full rounded-md border border-gray-300 p-2"
                  required
                />
                <textarea
                  placeholder="Clause Content"
                  value={newClauseContent}
                  onChange={(e) => setNewClauseContent(e.target.value)}
                  className="w-full rounded-md border border-gray-300 p-2 h-32"
                  required
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={createClauseMutation.isPending}
                    className="rounded-md bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
                  >
                    {createClauseMutation.isPending ? 'Saving...' : 'Add Clause'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingClause(false)}
                    className="rounded-md bg-gray-200 px-4 py-2 text-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {document.clauses.map((clause) => (
            <div key={clause.id} className={`rounded-lg bg-white p-6 shadow-sm border ${
              clause.isInternalOnly ? 'border-amber-100 bg-amber-50/20' : 'border-gray-200'
            }`}>
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-gray-900">{clause.title}</h3>
                  {clause.isInternalOnly && (
                    <span className="flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                      <Lock size={12} /> Internal
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {editingClauseId === clause.id ? (
                    <button
                      onClick={() => handleUpdateClause(clause.id)}
                      className="p-1.5 text-green-600 hover:bg-green-50 rounded-md"
                    >
                      <Save size={18} />
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingClauseId(clause.id);
                        setEditContent(clause.content);
                      }}
                      className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-md"
                    >
                      <Edit3 size={18} />
                    </button>
                  )}
                  <button
                    onClick={() => deleteClauseMutation.mutate(clause.id)}
                    className="p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 rounded-md"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              {editingClauseId === clause.id ? (
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full rounded-md border border-gray-300 p-2 h-40 focus:ring-indigo-500 focus:border-indigo-500"
                  autoFocus
                />
              ) : (
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {clause.content}
                </p>
              )}
            </div>
          ))}

          {document.clauses.length === 0 && !isAddingClause && (
            <div className="py-20 text-center text-gray-500 bg-white rounded-lg border border-dashed border-gray-300">
              This document has no clauses. Start by adding one.
            </div>
          )}
        </div>

        <div className="space-y-8">
          <div className="rounded-lg bg-white p-6 shadow-sm border border-gray-200">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Users size={20} className="text-indigo-600" />
              Collaborators
            </h2>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold">
                  {document.owner.name?.charAt(0) || document.owner.email.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">{document.owner.name || 'Owner'}</p>
                  <p className="text-xs text-gray-500">{document.owner.email}</p>
                </div>
                <span className="ml-auto text-[10px] font-bold uppercase tracking-wider text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded">Owner Org</span>
              </div>

              {document.collaborators.map((collab) => (
                <div key={collab.id} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-700 font-bold">
                    {collab.organization.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">{collab.organization.name}</p>
                    <p className="text-xs text-gray-500">Collaborator Org</p>
                  </div>
                </div>
              ))}

              <hr />

              {isAddingCollaborator ? (
                <form onSubmit={handleAddCollaborator} className="space-y-3">
                  <input
                    type="text"
                    placeholder="Organization ID"
                    value={newOrgId}
                    onChange={(e) => setNewOrgId(e.target.value)}
                    className="w-full text-sm rounded-md border border-gray-300 p-2"
                    required
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={addCollaboratorMutation.isPending}
                      className="flex-1 rounded-md bg-indigo-600 py-1.5 text-xs text-white disabled:opacity-50"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddingCollaborator(false)}
                      className="flex-1 rounded-md bg-gray-200 py-1.5 text-xs text-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => setIsAddingCollaborator(true)}
                  className="w-full py-2 text-sm text-indigo-600 font-medium hover:bg-indigo-50 rounded-md border border-dashed border-indigo-200"
                >
                  + Invite Organization
                </button>
              )}
            </div>
          </div>

          <div className="rounded-lg bg-zinc-900 p-6 shadow-sm text-white">
            <h2 className="text-lg font-bold mb-4">Document Info</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">ID</span>
                <span className="font-mono text-xs">{document.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Created</span>
                <span>{new Date(document.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Modified</span>
                <span>{new Date(document.updatedAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DocumentDetailPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}>
      <DocumentDetailContent />
    </Suspense>
  );
}
