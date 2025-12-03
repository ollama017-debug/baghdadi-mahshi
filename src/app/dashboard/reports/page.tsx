'use client';

import { useState, useEffect } from 'react';
import { supabase, Order, OrderItem, MenuItem, Category } from '@/lib/supabase';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  Package,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';

// ألوان للرسوم البيانية
const COLORS = ['#d4a574', '#8b5a2b', '#c49a6c', '#a0522d', '#deb887', '#cd853f'];

export default function ReportsPage() {
  interface ReportOrderItem extends OrderItem {
    menu_item?: Pick<MenuItem, 'name_ar' | 'price'> & {
      category?: Pick<Category, 'name_ar'>;
    };
  }

  type ReportOrder = Order & { items?: ReportOrderItem[] };

  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<ReportOrder[]>([]);
  const [categoriesCount, setCategoriesCount] = useState(0);
  const [itemsCount, setItemsCount] = useState(0);
  const [dateRange, setDateRange] = useState('week'); // week, month, year

  // جلب البيانات عند تحميل الصفحة
  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const [ordersRes, itemsCountRes, categoriesCountRes] = await Promise.all([
          supabase
            .from('orders')
            .select(`
              *,
              items:order_items(
                *,
                menu_item:menu_items(
                  name_ar,
                  price,
                  category:categories(name_ar)
                )
              )
            `)
            .order('created_at', { ascending: false }),
          supabase.from('menu_items').select('*', { count: 'exact', head: true }),
          supabase.from('categories').select('*', { count: 'exact', head: true }),
        ]);

        if (!isMounted) return;

        setOrders((ordersRes.data as ReportOrder[]) || []);
        setItemsCount(itemsCountRes.count || 0);
        setCategoriesCount(categoriesCountRes.count || 0);
      } catch (error) {
        console.error('Error fetching data:', error);
      }

      if (isMounted) {
        setLoading(false);
      }
    };

    void loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  // حساب إجمالي المبيعات
  const totalSales = orders.reduce((sum, order) => sum + (order.total_amount || 0), 0);
  
  // حساب عدد الطلبات المكتملة
  const completedOrders = orders.filter(o => o.status === 'completed').length;
  
  // حساب متوسط قيمة الطلب
  const avgOrderValue = orders.length > 0 ? totalSales / orders.length : 0;

  // بيانات المبيعات الأسبوعية
  const getWeeklySalesData = () => {
    const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const salesByDay = new Array(7).fill(0);
    const ordersCountByDay = new Array(7).fill(0);

    orders.forEach(order => {
      const date = new Date(order.created_at);
      const dayIndex = date.getDay();
      salesByDay[dayIndex] += order.total_amount || 0;
      ordersCountByDay[dayIndex] += 1;
    });

    return days.map((day, index) => ({
      name: day,
      المبيعات: salesByDay[index],
      الطلبات: ordersCountByDay[index],
    }));
  };

  // بيانات المبيعات الشهرية
  const getMonthlySalesData = () => {
    const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const salesByMonth = new Array(12).fill(0);

    orders.forEach(order => {
      const date = new Date(order.created_at);
      const monthIndex = date.getMonth();
      salesByMonth[monthIndex] += order.total_amount || 0;
    });

    return months.map((month, index) => ({
      name: month,
      المبيعات: salesByMonth[index],
    }));
  };

  // بيانات حالة الطلبات
  const getOrderStatusData = () => {
    const statusCounts: { [key: string]: number } = {};
    const statusLabels: { [key: string]: string } = {
      pending: 'قيد الانتظار',
      preparing: 'قيد التحضير',
      ready: 'جاهز',
      completed: 'مكتمل',
      cancelled: 'ملغي',
    };

    orders.forEach(order => {
      const status = order.status || 'pending';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    return Object.entries(statusCounts).map(([status, count]) => ({
      name: statusLabels[status] || status,
      value: count,
    }));
  };

  // بيانات الأطباق الأكثر مبيعاً
  const getTopItemsData = () => {
    const itemSales: { [key: string]: number } = {};

    orders.forEach(order => {
      if (order.items && Array.isArray(order.items)) {
        order.items.forEach((item) => {
          const itemName = item.menu_item?.name_ar || 'غير معروف';
          itemSales[itemName] = (itemSales[itemName] || 0) + (item.quantity || 1);
        });
      }
    });

    return Object.entries(itemSales)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        الكمية: count,
      }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#d4a574] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">جاري تحميل التقارير...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">التقارير والإحصائيات</h1>
          <p className="text-gray-500 mt-1">نظرة شاملة على أداء المطعم</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setDateRange('week')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              dateRange === 'week'
                ? 'bg-[#d4a574] text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            أسبوعي
          </button>
          <button
            onClick={() => setDateRange('month')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              dateRange === 'month'
                ? 'bg-[#d4a574] text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            شهري
          </button>
          <button
            onClick={() => setDateRange('year')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              dateRange === 'year'
                ? 'bg-[#d4a574] text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            سنوي
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">إجمالي المبيعات</p>
              <p className="text-2xl font-bold text-gray-800">{totalSales.toFixed(2)} ر.س</p>
              <div className="flex items-center gap-1 mt-2 text-green-600 text-sm">
                <ArrowUpRight className="w-4 h-4" />
                <span>+12.5%</span>
              </div>
            </div>
            <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center">
              <DollarSign className="w-7 h-7 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">عدد الطلبات</p>
              <p className="text-2xl font-bold text-gray-800">{orders.length}</p>
              <div className="flex items-center gap-1 mt-2 text-green-600 text-sm">
                <ArrowUpRight className="w-4 h-4" />
                <span>+8.2%</span>
              </div>
            </div>
            <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center">
              <ShoppingCart className="w-7 h-7 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">متوسط قيمة الطلب</p>
              <p className="text-2xl font-bold text-gray-800">{avgOrderValue.toFixed(2)} ر.س</p>
              <div className="flex items-center gap-1 mt-2 text-red-600 text-sm">
                <ArrowDownRight className="w-4 h-4" />
                <span>-2.4%</span>
              </div>
            </div>
            <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center">
              <TrendingUp className="w-7 h-7 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">الطلبات المكتملة</p>
              <p className="text-2xl font-bold text-gray-800">{completedOrders}</p>
              <div className="flex items-center gap-1 mt-2 text-green-600 text-sm">
                <ArrowUpRight className="w-4 h-4" />
                <span>+15.3%</span>
              </div>
            </div>
            <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center">
              <Package className="w-7 h-7 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Chart */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">المبيعات {dateRange === 'week' ? 'الأسبوعية' : dateRange === 'month' ? 'الشهرية' : 'السنوية'}</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dateRange === 'week' ? getWeeklySalesData() : getMonthlySalesData()}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d4a574" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#d4a574" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="المبيعات" 
                  stroke="#d4a574" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorSales)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Orders by Day Chart */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">عدد الطلبات حسب اليوم</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={getWeeklySalesData()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }} 
                />
                <Bar dataKey="الطلبات" fill="#d4a574" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Status Pie Chart */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">حالة الطلبات</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={getOrderStatusData()}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {getOrderStatusData().map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 mt-4">
            {getOrderStatusData().map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="text-sm text-gray-600">{entry.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Items Chart */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 lg:col-span-2">
          <h3 className="text-lg font-bold text-gray-800 mb-4">الأطباق الأكثر مبيعاً</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={getTopItemsData()} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={100} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }} 
                />
                <Bar dataKey="الكمية" fill="#8b5a2b" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Trend */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold text-gray-800 mb-4">اتجاه المبيعات الشهري</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={getMonthlySalesData()}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }} 
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="المبيعات" 
                stroke="#d4a574" 
                strokeWidth={3}
                dot={{ fill: '#d4a574', strokeWidth: 2, r: 6 }}
                activeDot={{ r: 8, fill: '#8b5a2b' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary Table */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold text-gray-800 mb-4">ملخص الإحصائيات</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-600">المؤشر</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-600">القيمة</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-600">التغيير</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-3 px-4 text-sm text-gray-800">إجمالي المبيعات</td>
                <td className="py-3 px-4 text-sm font-semibold text-gray-800">{totalSales.toFixed(2)} ر.س</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 text-sm text-green-600">
                    <TrendingUp className="w-4 h-4" /> +12.5%
                  </span>
                </td>
              </tr>
              <tr className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-3 px-4 text-sm text-gray-800">عدد الطلبات</td>
                <td className="py-3 px-4 text-sm font-semibold text-gray-800">{orders.length}</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 text-sm text-green-600">
                    <TrendingUp className="w-4 h-4" /> +8.2%
                  </span>
                </td>
              </tr>
              <tr className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-3 px-4 text-sm text-gray-800">متوسط قيمة الطلب</td>
                <td className="py-3 px-4 text-sm font-semibold text-gray-800">{avgOrderValue.toFixed(2)} ر.س</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 text-sm text-red-600">
                    <TrendingDown className="w-4 h-4" /> -2.4%
                  </span>
                </td>
              </tr>
              <tr className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-3 px-4 text-sm text-gray-800">عدد الأطباق</td>
                <td className="py-3 px-4 text-sm font-semibold text-gray-800">{itemsCount}</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 text-sm text-green-600">
                    <TrendingUp className="w-4 h-4" /> +5.0%
                  </span>
                </td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="py-3 px-4 text-sm text-gray-800">عدد الأقسام</td>
                <td className="py-3 px-4 text-sm font-semibold text-gray-800">{categoriesCount}</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 text-sm text-gray-500">
                    — 0%
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
