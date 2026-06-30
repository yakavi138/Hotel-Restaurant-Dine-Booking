import React from 'react';
import { useGetReservationsQuery, useUpdateReservationStatusMutation } from '../features/apiSlice';
import { Calendar, Clock, MapPin, CreditCard, ChevronRight, XOctagon } from 'lucide-react';

const MyBookings = () => {
  const { data: bookingRes, isLoading, refetch } = useGetReservationsQuery();
  const [updateStatus, { isLoading: isUpdating }] = useUpdateReservationStatusMutation();

  const handleCancel = async (bookingId) => {
    const confirmCancel = window.confirm('Are you sure you want to cancel this booking? A refund will be initiated.');
    if (!confirmCancel) return;

    try {
      await updateStatus({ id: bookingId, status: 'Cancelled' }).unwrap();
      alert('Reservation cancelled successfully and refund initiated.');
      refetch();
    } catch (err) {
      alert(err.data?.message || 'Cancellation failed.');
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const bookings = bookingRes?.data || [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-100 font-sans">Booking History</h1>
        <p className="text-slate-400 text-sm mt-1">Review your active table reservations and historical receipts.</p>
      </div>

      {bookings.length === 0 ? (
        <div className="glass p-12 text-center rounded-2xl border border-slate-800 flex flex-col items-center justify-center">
          <Calendar className="h-12 w-12 text-slate-650 mb-4" />
          <h4 className="text-xl font-bold text-slate-200">No Reservations Yet</h4>
          <p className="text-slate-400 text-sm mt-1">
            Browse our curated selection on the home page and make your first fine dining booking.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {bookings.map((booking) => {
            const rest = booking.restaurantId;
            const table = booking.tableId;
            const isCancelable = ['Pending', 'Confirmed'].includes(booking.status);

            return (
              <div key={booking._id} className="glass rounded-2xl p-6 border border-slate-850 flex flex-col space-y-4 relative overflow-hidden">
                {/* Status indicator glow */}
                <div className={`absolute top-0 right-0 w-24 h-1 ${
                  booking.status === 'Completed' ? 'bg-emerald-500' :
                  booking.status === 'Confirmed' ? 'bg-brand-500' :
                  booking.status === 'Cancelled' ? 'bg-rose-500' : 'bg-amber-500'
                }`}></div>

                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200">{rest?.name}</h3>
                    <p className="text-xs text-slate-400 flex items-center space-x-1 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                      <span>{rest?.address}, {rest?.city}</span>
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase border ${
                    booking.status === 'Completed' ? 'bg-emerald-950/40 border-emerald-800/40 text-emerald-400' :
                    booking.status === 'Confirmed' ? 'bg-brand-950/45 border-brand-850/50 text-brand-300' :
                    booking.status === 'Cancelled' ? 'bg-rose-950/40 border-rose-800/40 text-rose-450' :
                    'bg-amber-950/40 border-amber-800/40 text-amber-400'
                  }`}>
                    {booking.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-y border-slate-800/60 py-4 text-xs">
                  <div className="flex items-center space-x-2 text-slate-300">
                    <Calendar className="h-4 w-4 text-slate-500 shrink-0" />
                    <span>{new Date(booking.date).toDateString()}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-300">
                    <Clock className="h-4 w-4 text-slate-500 shrink-0" />
                    <span>{booking.timeSlot}</span>
                  </div>
                  <div className="text-slate-400">
                    Guests: <strong className="text-slate-200">{booking.guestCount} Diners</strong>
                  </div>
                  <div className="text-slate-400">
                    Table Number: <strong className="text-slate-200">{table ? `${table.tableNumber} (Floor ${table.floor})` : 'Auto Assigned'}</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <div className="flex items-center space-x-1.5 text-slate-450">
                    <CreditCard className="h-4 w-4 text-slate-500" />
                    <span>
                      Payment: <strong className={booking.paymentStatus === 'Paid' ? 'text-emerald-450' : 'text-slate-450'}>{booking.paymentStatus}</strong>
                    </span>
                  </div>

                  {isCancelable && (
                    <button
                      onClick={() => handleCancel(booking._id)}
                      disabled={isUpdating}
                      className="bg-rose-950/20 hover:bg-rose-950/80 border border-rose-900/30 hover:border-rose-800/80 text-rose-350 hover:text-white font-semibold py-1.5 px-3 rounded-lg flex items-center space-x-1 transition-all"
                    >
                      <XOctagon className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyBookings;
// (Clickable link: c:/Users/yakav/Desktop/Dine Booking System/frontend/src/pages/MyBookings.jsx)
