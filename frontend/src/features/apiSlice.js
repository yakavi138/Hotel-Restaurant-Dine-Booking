import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: 'http://localhost:5000/api',
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.token;
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['Restaurant', 'Table', 'Reservation', 'Waitlist', 'Analytics'],
  endpoints: (builder) => ({
    // Auth endpoints
    login: builder.mutation({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
    }),
    register: builder.mutation({
      query: (userData) => ({
        url: '/auth/register',
        method: 'POST',
        body: userData,
      }),
    }),
    verifyOtp: builder.mutation({
      query: (otpData) => ({
        url: '/auth/verify-otp',
        method: 'POST',
        body: otpData,
      }),
    }),
    resendOtp: builder.mutation({
      query: (emailData) => ({
        url: '/auth/resend-otp',
        method: 'POST',
        body: emailData,
      }),
    }),
    forgotPassword: builder.mutation({
      query: (emailData) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body: emailData,
      }),
    }),
    resetPassword: builder.mutation({
      query: ({ resetToken, password }) => ({
        url: `/auth/reset-password/${resetToken}`,
        method: 'PUT',
        body: { password },
      }),
    }),

    // Restaurant endpoints
    getRestaurants: builder.query({
      query: (params) => ({
        url: '/restaurants',
        params,
      }),
      providesTags: ['Restaurant'],
    }),
    getRestaurant: builder.query({
      query: (id) => `/restaurants/${id}`,
      providesTags: (result, error, id) => [{ type: 'Restaurant', id }],
    }),
    getRestaurantsByLocation: builder.query({
      query: (coords) => ({
        url: '/restaurants/location',
        params: coords,
      }),
      providesTags: ['Restaurant'],
    }),
    createRestaurant: builder.mutation({
      query: (data) => ({
        url: '/restaurants',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Restaurant'],
    }),
    updateRestaurant: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/restaurants/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => ['Restaurant', { type: 'Restaurant', id }],
    }),
    deleteRestaurant: builder.mutation({
      query: (id) => ({
        url: `/restaurants/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Restaurant'],
    }),

    // Tables endpoints
    getTables: builder.query({
      query: (restaurantId) => `/restaurants/${restaurantId}/tables`,
      providesTags: ['Table'],
    }),
    createTable: builder.mutation({
      query: ({ restaurantId, ...data }) => ({
        url: `/restaurants/${restaurantId}/tables`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Table'],
    }),
    updateTable: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/tables/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Table'],
    }),
    deleteTable: builder.mutation({
      query: (id) => ({
        url: `/tables/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Table'],
    }),

    // Reservations endpoints
    createReservation: builder.mutation({
      query: (bookingData) => ({
        url: '/reservations',
        method: 'POST',
        body: bookingData,
      }),
      invalidatesTags: ['Reservation', 'Table'],
    }),
    confirmReservation: builder.mutation({
      query: (confirmData) => ({
        url: '/reservations/confirm',
        method: 'POST',
        body: confirmData,
      }),
      invalidatesTags: ['Reservation', 'Table', 'Analytics'],
    }),
    getReservations: builder.query({
      query: () => '/reservations',
      providesTags: ['Reservation'],
    }),
    updateReservationStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/reservations/${id}/status`,
        method: 'PUT',
        body: { status },
      }),
      invalidatesTags: ['Reservation', 'Table', 'Analytics', 'Waitlist'],
    }),

    // Waitlist endpoints
    joinWaitlist: builder.mutation({
      query: (waitlistData) => ({
        url: '/waitlist',
        method: 'POST',
        body: waitlistData,
      }),
      invalidatesTags: ['Waitlist'],
    }),
    getWaitlist: builder.query({
      query: (restaurantId) => `/waitlist/restaurant/${restaurantId}`,
      providesTags: ['Waitlist'],
    }),
    leaveWaitlist: builder.mutation({
      query: (id) => ({
        url: `/waitlist/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Waitlist'],
    }),

    // Analytics endpoints
    getAnalytics: builder.query({
      query: (restaurantId) => `/analytics/${restaurantId}`,
      providesTags: ['Analytics'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useVerifyOtpMutation,
  useResendOtpMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useGetRestaurantsQuery,
  useGetRestaurantQuery,
  useLazyGetRestaurantsByLocationQuery,
  useCreateRestaurantMutation,
  useUpdateRestaurantMutation,
  useDeleteRestaurantMutation,
  useGetTablesQuery,
  useCreateTableMutation,
  useUpdateTableMutation,
  useDeleteTableMutation,
  useCreateReservationMutation,
  useConfirmReservationMutation,
  useGetReservationsQuery,
  useUpdateReservationStatusMutation,
  useJoinWaitlistMutation,
  useGetWaitlistQuery,
  useLeaveWaitlistMutation,
  useGetAnalyticsQuery,
} = apiSlice;
