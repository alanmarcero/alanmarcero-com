/**
 * @jest-environment jsdom
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ContactForm from './ContactForm';
import { mintStamp, sha256Hex } from '../utils/contactStamp';

jest.mock('../utils/contactStamp', () => ({
  mintStamp: jest.fn().mockResolvedValue(42),
  sha256Hex: jest.fn().mockResolvedValue('abc123'),
}));

const fill = (overrides = {}) => {
  const values = {
    name: ' Ada ',
    email: 'ada@example.com',
    message: 'Hello, lovely patches.',
    ...overrides,
  };
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: values.name } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: values.email } });
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: values.message } });
};
const submit = () => fireEvent.click(screen.getByRole('button', { name: /send message/i }));

describe('ContactForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
  });

  it('renders the fields and a send button', () => {
    render(<ContactForm />);
    expect(screen.getByLabelText('Name')).toBeRequired();
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Message')).toBeRequired();
    expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument();
  });

  it('hides the honeypot from people and assistive tech', () => {
    const { container } = render(<ContactForm />);
    const trap = container.querySelector('input[name="website"]');
    expect(trap).toHaveAttribute('tabindex', '-1');
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('posts a stamped message without credentials or referrer', async () => {
    render(<ContactForm />);
    fill();
    submit();
    expect(await screen.findByText(/on its way/i)).toBeInTheDocument();

    const [url, init] = global.fetch.mock.calls[0];
    expect(url).toBe('/api/contact');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('omit');
    expect(init.referrerPolicy).toBe('no-referrer');
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({ name: 'Ada', email: 'ada@example.com', message: 'Hello, lovely patches.', website: '', nonce: 42 });
    expect(typeof body.elapsedMs).toBe('number');
    expect(mintStamp).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ada', ts: body.ts }));
    expect(sha256Hex).toHaveBeenCalledWith(init.body);
    expect(init.headers['x-amz-content-sha256']).toBe('abc123');
    expect(screen.getByLabelText('Name')).toHaveValue('');
  });

  it('rejects whitespace-padded short messages before minting a stamp', async () => {
    render(<ContactForm />);
    fill({ message: 'hi          ' });
    submit();
    expect(await screen.findByText('Your message is a little short.')).toBeInTheDocument();
    expect(mintStamp).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('shows the server error and keeps the message', async () => {
    global.fetch.mockResolvedValue({ ok: false, json: async () => ({ error: 'Too many messages. Please try again later.' }) });
    render(<ContactForm />);
    fill();
    submit();
    expect(await screen.findByText('Too many messages. Please try again later.')).toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toHaveValue('Hello, lovely patches.');
  });

  it('falls back to a generic error without leaking internal network error strings', async () => {
    global.fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    render(<ContactForm />);
    fill();
    submit();
    expect(await screen.findByText(/could not be sent/i)).toBeInTheDocument();
    expect(screen.queryByText(/failed to fetch/i)).toBeNull();
  });

  it('disables the form and ignores duplicate submits while sending', async () => {
    let resolve;
    global.fetch.mockReturnValue(new Promise((r) => { resolve = r; }));
    const { container } = render(<ContactForm />);
    fill();
    const form = container.querySelector('form');
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(await screen.findByRole('button', { name: /sending/i })).toBeDisabled();
    expect(mintStamp).toHaveBeenCalledTimes(1);
    resolve({ ok: true, json: async () => ({}) });
    await waitFor(() => expect(screen.getByRole('button', { name: /send message/i })).toBeEnabled());
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});
