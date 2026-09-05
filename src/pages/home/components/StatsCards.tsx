interface StatCard {
  label: string;
  value: string;
  icon: string;
  color: string;
  bg: string;
  trend?: string;
  trendUp?: boolean;
}

interface StatsCardsProps {
  cards: StatCard[];
}

export default function StatsCards({ cards }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div key={card.label} className="bg-white rounded-2xl p-5 border border-gray-100 hover:border-gray-200 transition-all duration-200">
          <div className="flex items-start justify-between mb-4">
            <div className={`w-11 h-11 ${card.bg} rounded-xl flex items-center justify-center`}>
              <i className={`${card.icon} ${card.color} text-lg`}></i>
            </div>
            {card.trend && (
              <span className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${card.trendUp ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
                <i className={`${card.trendUp ? 'ri-arrow-up-line' : 'ri-arrow-down-line'} text-xs`}></i>
                {card.trend}
              </span>
            )}
          </div>
          <p className="text-2xl font-bold text-gray-900">{card.value}</p>
          <p className="text-gray-400 text-xs mt-1">{card.label}</p>
        </div>
      ))}
    </div>
  );
}
