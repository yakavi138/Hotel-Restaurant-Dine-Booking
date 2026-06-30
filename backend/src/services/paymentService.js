const Razorpay = require('razorpay');
const crypto = require('crypto');

let razorpayInstance = null;

try {
  if (
    process.env.RAZORPAY_KEY_ID &&
    !process.env.RAZORPAY_KEY_ID.startsWith('rzp_test_mock')
  ) {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    console.log('Razorpay initialized successfully.');
  } else {
    console.log('Razorpay using Simulated/Mock Mode.');
  }
} catch (error) {
  console.warn('Failed to initialize Razorpay SDK. Falling back to Mock Mode.', error.message);
}

const createOrder = async (amountInINR, receiptId) => {
  const amount = Math.round(amountInINR * 100); // convert to paise
  if (razorpayInstance) {
    try {
      const order = await razorpayInstance.orders.create({
        amount,
        currency: 'INR',
        receipt: receiptId,
      });
      return {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        mock: false,
      };
    } catch (error) {
      console.error('Razorpay Order Creation Failed:', error);
      throw error;
    }
  } else {
    // Generate mock order
    const mockOrderId = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
    return {
      id: mockOrderId,
      amount,
      currency: 'INR',
      mock: true,
    };
  }
};

const verifyPayment = (razorpayOrderId, razorpayPaymentId, razorpaySignature) => {
  if (razorpayOrderId.startsWith('order_mock_')) {
    // Mock validation always succeeds for mock order IDs
    return true;
  }

  if (!razorpayInstance) {
    return false;
  }

  try {
    const text = `${razorpayOrderId}|${razorpayPaymentId}`;
    const generated_signature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(text)
      .digest('hex');

    return generated_signature === razorpaySignature;
  } catch (error) {
    console.error('Payment Verification Error:', error);
    return false;
  }
};

module.exports = {
  createOrder,
  verifyPayment,
};
