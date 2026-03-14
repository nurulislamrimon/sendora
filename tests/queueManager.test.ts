import { describe, it, expect, beforeEach, vi } from 'vitest';
import { QueueManager } from '../src/queue/queueManager.js';

describe('QueueManager', () => {
  let queue: QueueManager;
  let mockProcessor: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockProcessor = vi.fn().mockResolvedValue({
      messageId: 'test-id',
      accepted: ['test@example.com'],
      rejected: [],
      pending: [],
    });

    queue = new QueueManager({
      concurrency: 2,
      delay: 50,
      maxRetries: 3,
    });
    queue.setProcessor(mockProcessor);
  });

  it('should enqueue email', () => {
    const id = queue.enqueue({
      to: 'test@example.com',
      subject: 'Test',
    });

    expect(id).toMatch(/^mail_/);
    expect(queue.getQueueSize()).toBe(1);
  });

  it('should process queued emails', async () => {
    queue.enqueue({
      to: 'test@example.com',
      subject: 'Test',
    });

    await new Promise((resolve) => setTimeout(resolve, 150));

    expect(mockProcessor).toHaveBeenCalled();
    expect(queue.getQueueSize()).toBe(0);
  });

  it('should handle multiple emails', async () => {
    queue.enqueue({ to: 'test1@example.com', subject: 'Test 1' });
    queue.enqueue({ to: 'test2@example.com', subject: 'Test 2' });
    queue.enqueue({ to: 'test3@example.com', subject: 'Test 3' });

    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(mockProcessor).toHaveBeenCalledTimes(3);
  });

  it('should clear queue', () => {
    queue.enqueue({ to: 'test@example.com', subject: 'Test' });
    queue.enqueue({ to: 'test2@example.com', subject: 'Test 2' });

    queue.clearQueue();

    expect(queue.getQueueSize()).toBe(0);
  });

  it('should stop processing after being started', async () => {
    queue.enqueue({ to: 'test@example.com', subject: 'Test' });

    queue.stopProcessing();
    queue.stopProcessing();

    expect(queue.getQueueSize()).toBe(1);
  });
});
