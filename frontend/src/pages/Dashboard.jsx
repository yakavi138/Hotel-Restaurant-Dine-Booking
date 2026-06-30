import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  useGetRestaurantsQuery,
  useGetAnalyticsQuery,
  useGetTablesQuery,
  useCreateTableMutation,
  useUpdateTableMutation,
  useGetReservationsQuery,
  useUpdateReservationStatusMutation,
  useGetWaitlistQuery,
} from '../features/apiSlice';
import {
  DollarSign,
  TrendingUp,
  Users,
  Grid,
  Plus,
  RefreshCw,
  Clock,
  Calendar,
  Check,
  XCircle,
  Activity,
  ClipboardList
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const [selectedRestId, setSelectedRestId] = useState('');

  // Table creation state
  const [newTableNum, setNewTableNum] = useState('');
  const [newTableCap, setNewTableCap] = useState(4);
  const [newTableFloor, setNewTableFloor] = useState(1);
  const [isAddingTable, setIsAddingTable] = useState(false);

  // RTK queries
  const { data: restRes, isLoading: loadingRests } = useGetRestaurantsQuery({
    ownerId: user?.role === 'Manager' ? user.id : undefined,
  });

  // Set default restaurant selection
  useEffect(() => {
    if (restRes?.data && restRes.data.length > 0 && !selectedRestId) {
      setSelectedRestId(restRes.data[0]._id);
    }
  }, [restRes, selectedRestId]);

  const { data: analyticsRes, isLoading: loadingAnalytics, refetch: refetchAnalytics } = useGetAnalyticsQuery(selectedRestId, {
    skip: !selectedRestId,
  });

  const { data: tablesRes, isLoading: loadingTables, refetch: refetchTables } = useGetTablesQuery(selectedRestId, {
    skip: !selectedRestId,
  });

  const { data: waitlistRes, refetch: refetchWaitlist } = useGetWaitlistQuery(selectedRestId, {
    skip: !selectedRestId,
  });

  const { data: allBookingsRes, refetch: refetchBookings } = useGetReservationsQuery();

  const [createTable, { isLoading: isCreatingTable }] = useCreateTableMutation();
  const [updateTable] = useUpdateTableMutation();
  const [updateReservationStatus] = useUpdateReservationStatusMutation();

  const handleAddTable = async (e) => {
    e.preventDefault();
    if (!newTableNum) return;

    try {
      await createTable({
        restaurantId: selectedRestId,
        tableNumber: newTableNum,
        capacity: newTableCap,
        floor: newTableFloor,
      }).unwrap();
      
      setNewTableNum('');
      setIsAddingTable(false);
      refetchTables();
      alert('Table added successfully!');
    } catch (err) {
      alert(err.data?.message || 'Failed to add table.');
    }
  };

  const handleToggleTableStatus = async (tableId, currentStatus) => {
    const nextStatus = currentStatus === 'Available' ? 'Maintenance' : 'Available';
    try {
      await updateTable({ id: tableId, status: nextStatus }).unwrap();
      refetchTables();
    } catch (err) {
      alert('Failed to update table status.');
    }
  };

  const handleUpdateBooking = async (bookingId, status) => {
    try {
      await updateReservationStatus({ id: bookingId, status }).unwrap();
      refetchBookings();
      refetchAnalytics();
      if (tablesRes) refetchTables();
      alert(`Booking status changed to ${status}`);
    } catch (err) {
      alert('Failed to update booking status.');
    }
  };

  const activeRest = restRes?.data?.find(r => r._id === selectedRestId);
  const analytics = analyticsRes?.data;
  const tables = tablesRes?.data || [];
  const waitlists = waitlistRes?.data || [];
  
  // Filter bookings belonging to selected restaurant
  const bookings = allBookingsRes?.data?.filter(b => b.restaurantId?._id === selectedRestId) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Top Selector Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center glass p-6 rounded-2xl border border-slate-850 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 font-sans">
            Business Dashboard
          </h1>
          <p className="text-slate-400 text-xs mt-1">Management Console for {activeRest?.name || 'Restaurant'}</p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {restRes?.data && restRes.data.length > 0 && (
            <select
              value={selectedRestId}
              onChange={(e) => setSelectedRestId(e.target.value)}
              className="bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-lg px-4 py-2 text-sm text-slate-200 outline-none w-full sm:w-60"
            >
              {restRes.data.map((r) => (
                <option key={r._id} value={r._id}>{r.name}</option>
              ))}
            </select>
          )}

          <button
            onClick={() => {
              refetchAnalytics();
              refetchTables();
              refetchBookings();
              refetchWaitlist();
            }}
            className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-slate-400 hover:text-white hover:border-slate-700 transition-all shrink-0"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loadingAnalytics ? (
        <div className="flex justify-center items-center py-20">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <>
          {/* Analytics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="glass p-6 rounded-2xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Total Revenue</p>
                <h3 className="text-2xl font-black mt-2 text-slate-100">
                  ₹{(analytics?.totalRevenue || 0).toLocaleString()}
                </h3>
              </div>
              <div className="bg-emerald-950/50 p-3 rounded-xl border border-emerald-900/30">
                <DollarSign className="h-6 w-6 text-emerald-450" />
              </div>
            </div>

            <div className="glass p-6 rounded-2xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Pre-Bookings Fee</p>
                <h3 className="text-2xl font-black mt-2 text-slate-100">
                  {analytics?.totalTransactions || 0} Paid
                </h3>
              </div>
              <div className="bg-brand-950/50 p-3 rounded-xl border border-brand-900/30">
                <TrendingUp className="h-6 w-6 text-brand-450" />
              </div>
            </div>

            <div className="glass p-6 rounded-2xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Seating Capacity</p>
                <h3 className="text-2xl font-black mt-2 text-slate-100">
                  {tables.reduce((sum, t) => sum + (t.status === 'Available' ? t.capacity : 0), 0)} Seats
                </h3>
              </div>
              <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                <Users className="h-6 w-6 text-brand-350" />
              </div>
            </div>

            <div className="glass p-6 rounded-2xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Waitlisted Guests</p>
                <h3 className="text-2xl font-black mt-2 text-slate-100">
                  {waitlists.filter(w => w.status === 'Waiting').length} Queued
                </h3>
              </div>
              <div className="bg-amber-950/50 p-3 rounded-xl border border-amber-900/30">
                <Activity className="h-6 w-6 text-amber-450" />
              </div>
            </div>
          </div>

          {/* Charts & Peak Hours */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Custom Visual Bar Chart for Peak Hours */}
            <div className="glass p-6 rounded-2xl border border-slate-800/80 lg:col-span-2">
              <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center space-x-2">
                <Clock className="h-5 w-5 text-brand-400" />
                <span>Peak Dining Hours Analysis</span>
              </h3>

              {analytics?.peakHours && analytics.peakHours.length > 0 ? (
                <div className="space-y-4">
                  {analytics.peakHours.map((slot) => {
                    const maxVal = Math.max(...analytics.peakHours.map(s => s.count)) || 1;
                    const percent = (slot.count / maxVal) * 100;
                    return (
                      <div key={slot._id} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-slate-300">{slot._id} Slot</span>
                          <span className="text-brand-300 font-bold">{slot.count} Bookings</span>
                        </div>
                        <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                          <div
                            style={{ width: `${percent}%` }}
                            className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full transition-all duration-1000"
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-slate-500 text-sm py-12 text-center">No reservations found to compile peak slot analytics.</p>
              )}
            </div>

            {/* Top Customer Spending Insights */}
            <div className="glass p-6 rounded-2xl border border-slate-800/80 lg:col-span-1">
              <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-brand-400" />
                <span>Customer Insights</span>
              </h3>

              {analytics?.customerInsights && analytics.customerInsights.length > 0 ? (
                <div className="space-y-4">
                  {analytics.customerInsights.map((cust) => (
                    <div key={cust._id} className="flex justify-between items-center text-xs p-3 bg-slate-900/60 rounded-xl border border-slate-850">
                      <div>
                        <p className="font-bold text-slate-200">{cust.name}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{cust.email}</p>
                      </div>
                      <div className="text-right">
                        <span className="bg-brand-950 text-brand-300 font-bold px-2 py-1 rounded text-[10px] border border-brand-900/40">
                          {cust.bookingsCount} Visits
                        </span>
                        <p className="text-[10px] text-slate-400 mt-1">Total {cust.totalGuests} Guests</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 text-sm py-12 text-center">No visitor insights available yet.</p>
              )}
            </div>
          </div>

          {/* Tables and Booking Management Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Table layout setup */}
            <div className="glass p-6 rounded-2xl border border-slate-800/80 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-250 flex items-center space-x-2">
                  <Grid className="h-5 w-5 text-brand-400" />
                  <span>Physical Seating layout</span>
                </h3>

                <button
                  onClick={() => setIsAddingTable(!isAddingTable)}
                  className="bg-brand-950/60 text-brand-300 border border-brand-900/40 hover:text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-all"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Table</span>
                </button>
              </div>

              {isAddingTable && (
                <form onSubmit={handleAddTable} className="bg-slate-900 p-4 rounded-xl border border-slate-800 grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Table Number</label>
                    <input
                      type="text"
                      value={newTableNum}
                      onChange={(e) => setNewTableNum(e.target.value)}
                      placeholder="e.g. T7"
                      className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 outline-none w-full"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Seats Capacity</label>
                    <input
                      type="number"
                      min="1"
                      value={newTableCap}
                      onChange={(e) => setNewTableCap(parseInt(e.target.value))}
                      className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 outline-none w-full"
                      required
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={isCreatingTable}
                      className="bg-brand-650 hover:bg-brand-600 text-white font-semibold py-1.5 w-full rounded text-xs transition-all"
                    >
                      {isCreatingTable ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {tables.map((tbl) => (
                  <div key={tbl._id} className="bg-slate-900/50 p-4 rounded-xl border border-slate-850 text-center flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-slate-400">Table</p>
                      <h4 className="text-xl font-black text-slate-200 mt-0.5">{tbl.tableNumber}</h4>
                      <p className="text-[10px] text-slate-400 mt-1">{tbl.capacity} Seats (Floor {tbl.floor})</p>
                    </div>

                    <button
                      onClick={() => handleToggleTableStatus(tbl._id, tbl.status)}
                      className={`text-[10px] font-semibold py-1.5 px-3 rounded-lg border w-full mt-4 transition-all ${
                        tbl.status === 'Available'
                          ? 'bg-emerald-950/20 border-emerald-900/40 text-emerald-450'
                          : 'bg-rose-950/20 border-rose-900/40 text-rose-450'
                      }`}
                    >
                      {tbl.status === 'Available' ? 'Available' : 'Maintenance'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Reservations tracker */}
            <div className="glass p-6 rounded-2xl border border-slate-800/80 space-y-6">
              <h3 className="text-lg font-bold text-slate-250 flex items-center space-x-2">
                <ClipboardList className="h-5 w-5 text-brand-400" />
                <span>Active Reservations</span>
              </h3>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {bookings.length === 0 ? (
                  <p className="text-slate-500 text-xs py-10 text-center">No reservations placed for this venue.</p>
                ) : (
                  bookings.map((booking) => (
                    <div key={booking._id} className="p-4 bg-slate-900/40 rounded-xl border border-slate-850 flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <p className="text-xs font-bold text-slate-200">{booking.userId?.name}</p>
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded border uppercase ${
                            booking.status === 'Seated' ? 'bg-indigo-950 border-indigo-900 text-indigo-400' :
                            booking.status === 'Confirmed' ? 'bg-brand-950 border-brand-900 text-brand-400' :
                            booking.status === 'Completed' ? 'bg-emerald-950 border-emerald-900 text-emerald-400' :
                            'bg-slate-950 border-slate-800 text-slate-500'
                          }`}>
                            {booking.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-450">
                          {new Date(booking.date).toLocaleDateString()} | Slot {booking.timeSlot}
                        </p>
                        <p className="text-[9px] text-slate-450">
                          {booking.guestCount} Diners (Table {booking.tableId?.tableNumber})
                        </p>
                      </div>

                      <div className="flex space-x-1 shrink-0">
                        {booking.status === 'Confirmed' && (
                          <button
                            onClick={() => handleUpdateBooking(booking._id, 'Seated')}
                            className="bg-indigo-950/60 border border-indigo-900/40 text-indigo-400 p-1.5 rounded hover:bg-indigo-900 hover:text-white transition-all"
                            title="Mark as Seated"
                          >
                            <Users className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {booking.status === 'Seated' && (
                          <button
                            onClick={() => handleUpdateBooking(booking._id, 'Completed')}
                            className="bg-emerald-950/60 border border-emerald-900/40 text-emerald-400 p-1.5 rounded hover:bg-emerald-900 hover:text-white transition-all"
                            title="Complete Booking"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {['Confirmed', 'Pending'].includes(booking.status) && (
                          <button
                            onClick={() => handleUpdateBooking(booking._id, 'Cancelled')}
                            className="bg-rose-950/60 border border-rose-900/40 text-rose-400 p-1.5 rounded hover:bg-rose-900 hover:text-white transition-all"
                            title="Cancel Reservation"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
// (Clickable link: c:/Users/yakav/Desktop/Dine Booking System/frontend/src/pages/Dashboard.jsx)
