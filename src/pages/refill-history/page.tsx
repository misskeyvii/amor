import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthState } from '../../hooks/useAuth';
import { getRefillLogs, type RefillLog } from '../../services/refillLogs';

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-KE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

interface GroupedLogs {
  date: string;
  displayDate: string;
  logs: RefillLog[];
  totalRefills: number;
  totalRestocks: number;
}

export default function RefillHistoryPage() {
  const { user, loading: authLoading } = useAuthState();
  const navigate = useNavigate();
  const [logs, setLogs] = useState<RefillLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'gas_refill' | 'stock_restock'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (user?.role !== 'admin') {
      navigate('/');
      return;
    }

    getRefillLogs().then((data) => {
      setLogs(data);
      setLoading(false);
    });
  }, [user, authLoading, navigate]);

  const groupedByDate = useMemo(() => {
    // Filter logs
    const filtered = logs.filter((log) => {
      if (filterType !== 'all' && log.type !== filterType) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          log.product_name.toLowerCase().includes(query) ||
          log.shop_name.toLowerCase().includes(query) ||
          log.notes?.toLowerCase().includes(query)
        );
      }
      return true;
    });

    // Group by date
    const grouped = new Map<string, RefillLog[]>();
    filtered.forEach((log) => {
      const date = log.created_at.split('T')[0]; // Get YYYY-MM-DD
      if (!grouped.has(date)) {
        grouped.set(date, []);
      }
      grouped.get(date)!.push(log);
    });

    // Convert to array and add metadata
    const result: GroupedLogs[] = Array.from(grouped.entries())
      .map(([date, logs]) => ({
        date,
        displayDate: formatDateHeader(date),
        logs: logs.sort((a, b) => b.created_at.localeCompare(a.created_at)),
        totalRefills: logs.filter((l) => l.type === 'gas_refill').reduce((sum, l) => sum + l.quantity, 0),
        totalRestocks: logs.filter((l) => l.type === 'stock_restock').reduce((sum, l) => sum + l.quantity, 0),
      }))
      .sort((a, b) => b.date.localeCompare(a.date)); // Most recent first

    return result;
  }, [logs, filterType, searchQuery]);

  const totalStats = useMemo(() => {
    const filtered = logs.filter((log) => {
      if (filterType !== 'all' && log.type !== filterType) return false;
      return true;
    });

    return {
      totalLogs: filtered.length,
      totalRefills: filtered.filter((l) => l.type === 'gas_refill').reduce((sum, l) => sum + l.quantity, 0),
      totalRestocks: filtered.filter((l) => l.type === 'stock_restock').reduce((sum, l) => sum + l.quantity, 0),
      uniqueDates: groupedByDate.length,
    };
  }, [logs, filterType, groupedByDate.length]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400 text-sm">
        Loading refill history...
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24 lg:pb-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Refill & Restock History</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          View all refills and restocks organized by date
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'Total Records',
            value: totalStats.totalLogs,
            icon: 'ri-file-list-line',
            color: 'text-blue-600',
            bg: 'bg-blue-50',
          },
          {
            label: 'Gas Refills',
            value: totalStats.totalRefills,
            icon: 'ri-fire-line',
            color: 'text-orange-600',
            bg: 'bg-orange-50',
          },
          {
            label: 'Stock Restocks',
            value: totalStats.totalRestocks,
            icon: 'ri-archive-line',
            color: 'text-emerald-600',
            bg: 'bg-emerald-50',
          },
          {
            label: 'Days Tracked',
            value: totalStats.uniqueDates,
            icon: 'ri-calendar-line',
            color: 'text-violet-600',
            bg: 'bg-violet-50',
          },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <div className={`w-9 h-9 ${stat.bg} rounded-xl flex items-center justify-center mb-2`}>
              <i className={`${stat.icon} ${stat.color} text-base`}></i>
            </div>
            <p className="text-xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <input
                type="text"
                placeholder="Search by product, shop, or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
            <button
              onClick={() => setFilterType('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                filterType === 'all'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterType('gas_refill')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                filterType === 'gas_refill'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <i className="ri-fire-line mr-1.5"></i>Gas
            </button>
            <button
              onClick={() => setFilterType('stock_restock')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                filterType === 'stock_restock'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <i className="ri-archive-line mr-1.5"></i>Stock
            </button>
          </div>
        </div>
      </div>

      {/* Grouped History */}
      {groupedByDate.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 py-16 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <i className="ri-history-line text-2xl text-gray-400"></i>
          </div>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">No Records Found</h3>
          <p className="text-xs text-gray-400">
            {searchQuery || filterType !== 'all'
              ? 'Try adjusting your filters'
              : 'Refill history will appear here'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map((group) => (
            <div key={group.date} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              {/* Date Header */}
              <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                      <i className="ri-calendar-line text-emerald-600 text-lg"></i>
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-gray-900">{group.displayDate}</h2>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {group.logs.length} record{group.logs.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {group.totalRefills > 0 && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-100 text-orange-700">
                        <i className="ri-fire-line mr-1"></i>
                        {group.totalRefills} refill{group.totalRefills !== 1 ? 's' : ''}
                      </span>
                    )}
                    {group.totalRestocks > 0 && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                        <i className="ri-archive-line mr-1"></i>
                        {group.totalRestocks} restock{group.totalRestocks !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Logs List */}
              <div className="divide-y divide-gray-50">
                {group.logs.map((log) => (
                  <div key={log.id} className="px-5 py-4 hover:bg-gray-50/50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                            log.type === 'gas_refill' ? 'bg-orange-50' : 'bg-blue-50'
                          }`}
                        >
                          <i
                            className={`text-base ${
                              log.type === 'gas_refill'
                                ? 'ri-fire-line text-orange-500'
                                : 'ri-archive-line text-blue-500'
                            }`}
                          ></i>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-semibold text-gray-900 truncate">
                              {log.product_name}
                            </p>
                            <span
                              className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${
                                log.type === 'gas_refill'
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                            >
                              +{log.quantity} {log.type === 'gas_refill' ? 'cyl' : 'units'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400">
                            <i className="ri-store-2-line mr-1"></i>
                            {log.shop_name}
                          </p>
                          {log.notes && (
                            <p className="text-xs text-gray-500 mt-1.5 italic">
                              <i className="ri-sticky-note-line mr-1"></i>
                              {log.notes}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs font-medium text-gray-600">
                          {formatTime(log.created_at)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function formatDateHeader(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);

  if (targetDate.getTime() === today.getTime()) {
    return 'Today';
  } else if (targetDate.getTime() === yesterday.getTime()) {
    return 'Yesterday';
  } else {
    return formatDate(dateStr);
  }
}
