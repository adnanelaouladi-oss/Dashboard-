import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import Footer from '../components/Footer';

interface DailyReport {
  id: string;
  report_date: string | null;
  morning_program_rating: string | null;
  evening_program_rating: string | null;
  night_program_rating: string | null;
  nutrition_rating: string | null;
  relationships_rating: string | null;
  general_notes: string | null;
  created_at: string;
  updated_at: string;
}

const ratingValue = (rating: string | null) => {
  if (!rating) return null;
  const numeric = Number(rating);
  if (!Number.isNaN(numeric)) return numeric;
  const filled = (rating.match(/★|⭐|●/g) || []).length;
  return filled || null;
};

const StarRating = ({ rating }: { rating: string | null }) => {
  const value = ratingValue(rating);
  if (value === null) return <span className="text-gray-400">—</span>;

  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={16}
          className={index < value ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
        />
      ))}
    </div>
  );
};

export default function DailyReports() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const { data, error: queryError } = await supabase
          .from('daily_camp_reports')
          .select('*')
          .order('report_date', { ascending: false });

        if (queryError) {
          setError(`[${queryError.code}] ${queryError.message}`);
          return;
        }

        setReports(data || []);
      } catch (fetchError) {
        const message = fetchError instanceof Error ? fetchError.message : 'Erreur inconnue';
        setError(`Erreur lors du chargement des rapports: ${message}`);
      } finally {
        setIsLoading(false);
      }
    };

    fetchReports();
  }, []);

  const uniqueDates = useMemo(
    () => Array.from(new Set(reports.map((report) => report.report_date).filter(Boolean))) as string[],
    [reports]
  );

  const filteredReports = useMemo(() => {
    const normalizedSearch = searchTerm.toLowerCase();

    return reports
      .filter((report) => {
        const matchesSearch =
          !normalizedSearch ||
          report.general_notes?.toLowerCase().includes(normalizedSearch) ||
          report.report_date?.includes(normalizedSearch);
        return matchesSearch && (!filterDate || report.report_date === filterDate);
      })
      .sort((first, second) => {
        const firstDate = new Date(first.report_date || first.created_at).getTime();
        const secondDate = new Date(second.report_date || second.created_at).getTime();
        return sortOrder === 'desc' ? secondDate - firstDate : firstDate - secondDate;
      });
  }, [filterDate, reports, searchTerm, sortOrder]);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getAverageRating = (report: DailyReport) => {
    const ratings = [
      ratingValue(report.morning_program_rating),
      ratingValue(report.evening_program_rating),
      ratingValue(report.night_program_rating),
      ratingValue(report.nutrition_rating),
      ratingValue(report.relationships_rating),
    ].filter((rating): rating is number => rating !== null);

    if (ratings.length === 0) return '—';
    return (ratings.reduce((total, rating) => total + rating, 0) / ratings.length).toFixed(1);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <div className="flex flex-1">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-700 text-sm font-medium">{error}</p>
              </div>
            )}
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900">Rapports Quotidiens</h1>
              <p className="text-gray-600 mt-1">Consultez les rapports quotidiens enregistrés</p>
            </div>
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <div className="mb-6 relative">
                <Search className="absolute left-3 top-3 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-shm-red"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ordre</label>
                  <select
                    value={sortOrder}
                    onChange={(event) => setSortOrder(event.target.value as 'desc' | 'asc')}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-shm-red"
                  >
                    <option value="desc">Plus récents → Plus anciens</option>
                    <option value="asc">Plus anciens → Plus récents</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                  <select
                    value={filterDate}
                    onChange={(event) => setFilterDate(event.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-shm-red"
                  >
                    <option value="">Toutes les dates</option>
                    {uniqueDates.map((date) => (
                      <option key={date} value={date}>{formatDate(date)}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            {isLoading && (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-shm-red" />
                <p className="ml-2 text-gray-600">Chargement des rapports...</p>
              </div>
            )}
            {!isLoading && (
              <div className="space-y-4">
                {filteredReports.length > 0 ? filteredReports.map((report) => (
                  <article key={report.id} className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h2 className="text-lg font-semibold text-gray-900">Rapport du {formatDate(report.report_date)}</h2>
                        <p className="text-sm text-gray-500 mt-1">Enregistré le {new Date(report.created_at).toLocaleString('fr-FR')}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Note moyenne</p>
                        <p className="text-lg font-bold text-shm-red">{getAverageRating(report)}{getAverageRating(report) === '—' ? '' : '/5'}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-sm">
                      <div><p className="text-gray-600 mb-1">Matin</p><StarRating rating={report.morning_program_rating} /></div>
                      <div><p className="text-gray-600 mb-1">Après-midi</p><StarRating rating={report.evening_program_rating} /></div>
                      <div><p className="text-gray-600 mb-1">Soir</p><StarRating rating={report.night_program_rating} /></div>
                      <div><p className="text-gray-600 mb-1">Alimentation</p><StarRating rating={report.nutrition_rating} /></div>
                      <div><p className="text-gray-600 mb-1">Chefs</p><StarRating rating={report.relationships_rating} /></div>
                    </div>
                    <button
                      onClick={() => navigate(`/daily-reports/${report.id}`)}
                      className="mt-4 text-shm-red hover:text-red-700 font-semibold"
                    >
                      Afficher plus →
                    </button>
                  </article>
                )) : (
                  <div className="bg-white rounded-lg shadow-md p-8 text-center"><p className="text-gray-500">Aucun rapport trouvé</p></div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
      <Footer />
    </div>
  );
}
