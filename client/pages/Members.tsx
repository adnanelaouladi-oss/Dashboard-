import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import Footer from '../components/Footer';

interface Member {
  id: string;
  generated_id: string | null;
  first_name: string | null;
  last_name: string | null;
  birth_date: string | null;
  age: number | null;
  gender: string | null;
  patrol_name: string | null;
  role_name: string | null;
  is_high_patrol: boolean | null;
  user_phone: string | null;
  guardian_first_name: string | null;
  guardian_last_name: string | null;
  guardian_relationship: string | null;
  guardian_cin: string | null;
  father_phone: string | null;
  mother_phone: string | null;
  home_phone: string | null;
  additional_info: string | null;
  pdf_url: string | null;
  qr_code_url: string | null;
  documents_generated_at: string | null;
  created_at: string;
  updated_at: string;
}

const columns: { key: keyof Member; label: string }[] = [
  { key: 'id', label: 'ID' }, { key: 'generated_id', label: 'Identifiant généré' }, { key: 'first_name', label: 'Prénom' }, { key: 'last_name', label: 'Nom' },
  { key: 'birth_date', label: 'Date de naissance' }, { key: 'age', label: 'Âge' }, { key: 'gender', label: 'Genre' }, { key: 'patrol_name', label: 'Patrouille' },
  { key: 'role_name', label: 'Rôle' }, { key: 'is_high_patrol', label: 'Haute patrouille' }, { key: 'user_phone', label: 'Téléphone membre' },
  { key: 'guardian_first_name', label: 'Prénom responsable' }, { key: 'guardian_last_name', label: 'Nom responsable' }, { key: 'guardian_relationship', label: 'Lien responsable' },
  { key: 'guardian_cin', label: 'CIN responsable' }, { key: 'father_phone', label: 'Téléphone père' }, { key: 'mother_phone', label: 'Téléphone mère' },
  { key: 'home_phone', label: 'Téléphone domicile' }, { key: 'additional_info', label: 'Informations complémentaires' }, { key: 'pdf_url', label: 'PDF' },
  { key: 'qr_code_url', label: 'QR Code' }, { key: 'documents_generated_at', label: 'Documents générés le' }, { key: 'created_at', label: 'Créé le' }, { key: 'updated_at', label: 'Mis à jour le' },
];

const formatValue = (value: Member[keyof Member]) => {
  if (value === null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  return String(value);
};

export default function Members() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const { data, error: queryError } = await supabase
          .from('member_profiles')
          .select('*')
          .order('first_name', { ascending: true })
          .order('last_name', { ascending: true });
        if (queryError) {
          setError(`[${queryError.code}] ${queryError.message}`);
          return;
        }
        setMembers(data || []);
      } catch (fetchError) {
        const message = fetchError instanceof Error ? fetchError.message : 'Erreur inconnue';
        setError(`Erreur lors du chargement des membres: ${message}`);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMembers();
    const subscription = supabase.channel('members_updates').on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'member_profiles' },
      () => fetchMembers()
    ).subscribe();
    return () => { subscription.unsubscribe(); };
  }, []);

  const filteredMembers = useMemo(() => {
    const normalizedSearch = searchTerm.toLowerCase();
    return members.filter((member) =>
      !normalizedSearch ||
      (member.first_name || '').toLowerCase().includes(normalizedSearch) ||
      (member.last_name || '').toLowerCase().includes(normalizedSearch) ||
      (member.patrol_name || '').toLowerCase().includes(normalizedSearch)
    );
  }, [members, searchTerm]);

  const renderValue = (member: Member, key: keyof Member) => {
    const value = member[key];
    if ((key === 'pdf_url' || key === 'qr_code_url') && typeof value === 'string' && value) {
      return <a href={value} target="_blank" rel="noreferrer" className="text-shm-red hover:text-red-700 underline">Ouvrir</a>;
    }
    return formatValue(value);
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} userName="Chef Principal" />
      <div className="flex flex-1">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="flex-1 container mx-auto px-4 py-8">
          {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg"><p className="text-red-700 text-sm font-medium">{error}</p></div>}
          <div className="mb-8"><h1 className="section-title">Gestion des Membres</h1><p className="text-gray-600">{filteredMembers.length} membre{filteredMembers.length !== 1 ? 's' : ''} au total</p></div>
          <div className="mb-6 relative"><Search className="absolute left-3 top-3 text-gray-400" size={20} /><input type="text" placeholder="Rechercher par nom, prénom ou patrouille..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-shm-red" /></div>
          {isLoading && <div className="flex items-center justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-shm-red" /><p className="ml-2 text-gray-600">Chargement des membres...</p></div>}
          {!isLoading && <div className="bg-white rounded-lg shadow-md overflow-hidden">
            {filteredMembers.length > 0 ? <div className="overflow-x-auto"><table className="w-full"><thead className="bg-gray-100 border-b border-gray-200"><tr>{columns.map((column) => <th key={column.key} className="px-6 py-3 text-left text-sm font-semibold text-gray-900 whitespace-nowrap">{column.label}</th>)}<th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th></tr></thead><tbody className="divide-y divide-gray-200">{filteredMembers.map((member) => <tr key={member.id} className="hover:bg-gray-50 transition-colors">{columns.map((column) => <td key={column.key} className="px-6 py-4 text-sm text-gray-600 align-top">{renderValue(member, column.key)}</td>)}<td className="px-6 py-4"><button onClick={() => navigate(`/members/${member.id}`)} className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Afficher plus" aria-label={`Afficher plus pour ${member.first_name || ''} ${member.last_name || ''}`}><Eye size={18} /></button></td></tr>)}</tbody></table></div> : <div className="px-6 py-12 text-center"><p className="text-gray-500 text-sm">{searchTerm ? 'Aucun membre ne correspond à votre recherche' : 'Aucun membre enregistré'}</p></div>}
          </div>}
        </main>
      </div>
      <Footer />
    </div>
  );
}
