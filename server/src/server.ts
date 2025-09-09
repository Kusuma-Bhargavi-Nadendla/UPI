import * as http from 'http';
import * as url from 'url';

// In-memory "database" for learning
let payments: Record<string, any> = {};

const hostname = 'localhost';
const port = 5000;

const server = http.createServer(async (req, res) => {
  const reqUrl = url.parse(req.url!, true);

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // POST /api/initiate-payment
  if (req.method === 'POST' && reqUrl.pathname === '/api/initiate-payment') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', () => {
      try {
        const { amount, items } = JSON.parse(body);

        // Generate unique payment ID
        const paymentId = `pay_${Date.now()}`;

        // Log payment attempt
        payments[paymentId] = {
          id: paymentId,
          amount,
          items,
          initiatedAt: new Date().toISOString(),
          status: 'initiated'
        };

        console.log(`[SERVER] Payment initiated:`, payments[paymentId]);

        // Return paymentId to frontend
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          success: true,
          paymentId: paymentId,
          message: "Payment initiated. Use this ID for UPI payment."
        }));
      } catch (e) {
        res.statusCode = 400;
        res.end('Invalid JSON');
      }
    });
    return;
  }

  // GET /api/payment-status/:id (simulate checking status)
  if (req.method === 'GET' && reqUrl.pathname?.startsWith('/api/payment-status/')) {
    const paymentId = reqUrl.pathname.split('/').pop()!;

    // Simulate: 70% chance success after initiation
    if (payments[paymentId]) {
      // Randomly mark as success/failure for simulation
      if (payments[paymentId].status === 'initiated') {
        payments[paymentId].status = Math.random() > 0.3 ? 'success' : 'failure';
        payments[paymentId].completedAt = new Date().toISOString();
      }

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(payments[paymentId]));
    } else {
      res.statusCode = 404;
      res.end('Payment not found');
    }
    return;
  }

  // Health check
  if (req.method === 'GET' && reqUrl.pathname === '/health') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ status: 'OK', payments: Object.keys(payments).length }));
    return;
  }

  res.statusCode = 404;
  res.end('Not Found');
});

server.listen(port, hostname, () => {
  console.log(`Server running at http://${hostname}:${port}`);
  console.log(`Try: http://${hostname}:${port}/health`);
});