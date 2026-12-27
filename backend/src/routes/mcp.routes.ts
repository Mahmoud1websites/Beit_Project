import express, { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { mcpLimiter } from '../middlewares/rateLimiter.js';
import { createMcpServer } from '../mcp/server.js';

const router = Router();

function methodNotAllowed(res: Response): void {
  res.status(405).json({
    jsonrpc: '2.0',
    error: {
      code: -32000,
      message: 'Method not allowed',
    },
    id: null,
  });
}

router.post(
  '/',
  mcpLimiter,
  express.json({ limit: '100kb' }),
  async (req: Request, res: Response, next: NextFunction) => {
    const server = createMcpServer();
    const transport = new StreamableHTTPServerTransport();

    res.once('close', () => {
      void transport.close();
      void server.close();
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      next(error);
    }
  }
);

router.get('/', (_req: Request, res: Response) => {
  methodNotAllowed(res);
});

router.delete('/', (_req: Request, res: Response) => {
  methodNotAllowed(res);
});

router.use(
  (
    error: unknown,
    _req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    if (error instanceof SyntaxError) {
      res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32700, message: 'Parse error' },
        id: null,
      });
      return;
    }
    if (
      error instanceof Error &&
      'status' in error &&
      error.status === 413
    ) {
      res.status(413).json({
        jsonrpc: '2.0',
        error: { code: -32600, message: 'Request too large' },
        id: null,
      });
      return;
    }
    next(error);
  }
);

export default router;
