const { admin, db } = require('../config/firebase');
const { ORDER_STATUSES, CANCELLABLE_STATUSES } = require('../utils/constants');

async function listOrders(req, res, next) {
  try {
    const snap = await db
      .collection('orders')
      .where('userId', '==', req.user.uid)
      .orderBy('createdAt', 'desc')
      .get();

    const orders = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return res.json({ success: true, data: orders });
  } catch (err) {
    return next(err);
  }
}

async function getOrderDetails(req, res, next) {
  try {
    const snap = await db.collection('orders').doc(req.params.orderId).get();
    if (!snap.exists) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const order = snap.data();
    if (order.userId !== req.user.uid) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    return res.json({ success: true, data: { id: snap.id, ...order } });
  } catch (err) {
    return next(err);
  }
}

async function cancelOrder(req, res, next) {
  try {
    const { orderId } = req.params;
    const orderRef = db.collection('orders').doc(orderId);

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists) {
        const err = new Error('Order not found');
        err.statusCode = 404;
        throw err;
      }

      const order = snap.data();
      if (order.userId !== req.user.uid) {
        const err = new Error('Forbidden');
        err.statusCode = 403;
        throw err;
      }

      if (!CANCELLABLE_STATUSES.has(order.status)) {
        const err = new Error(`Order cannot be cancelled in status: ${order.status}`);
        err.statusCode = 409;
        throw err;
      }

      for (const item of order.items || []) {
        if (item.productId) {
          tx.update(db.collection('products').doc(item.productId), {
            stock: admin.firestore.FieldValue.increment(Number(item.quantity || 0)),
          });
        }
      }

      tx.update(orderRef, {
        status: ORDER_STATUSES.CANCELLED,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    return res.json({ success: true, message: 'Order cancelled', status: ORDER_STATUSES.CANCELLED });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listOrders, getOrderDetails, cancelOrder };