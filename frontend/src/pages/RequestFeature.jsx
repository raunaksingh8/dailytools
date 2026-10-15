
import React, { useState } from 'react';
import { API_URL } from '../config/api';
import '../styles/request-feature.css';

const MAX_MESSAGE_LENGTH = 500;

const RequestFeature = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        message: '',
    });

    const [loading, setLoading] = useState(false);
    const [notice, setNotice] = useState({
        type: '',
        message: '',
    });

    const handleChange = (e) => {
        const { name, value } = e.target;

        if (name === 'name' && !/^[a-zA-Z\s]*$/.test(value)) {
            return;
        }

        if (name === 'phone' && !/^\d{0,10}$/.test(value)) {
            return;
        }

        if (name === 'message' && value.length > MAX_MESSAGE_LENGTH) {
            return;
        }

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        // Clear an old validation or API message when the user edits the form.
        setNotice({ type: '', message: '' });
    };

    const showError = (message) => {
        setNotice({ type: 'error', message });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loading) return;

        const { name, email, phone, message } = formData;
        const trimmedName = name.trim();
        const trimmedEmail = email.trim();
        const trimmedPhone = phone.trim();
        const trimmedMessage = message.trim();

        if (!trimmedName || !trimmedEmail || !trimmedMessage) {
            showError('Name, email, and feature request are required.');
            return;
        }

        if (trimmedName.length > 50) {
            showError('Name must not exceed 50 characters.');
            return;
        }

        if (!/^[a-zA-Z\s]+$/.test(trimmedName)) {
            showError('Name must contain only letters and spaces.');
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            showError('Please enter a valid email address without spaces.');
            return;
        }

        if (trimmedPhone && !/^\d{10}$/.test(trimmedPhone)) {
            showError('Phone number must contain exactly 10 digits without spaces.');
            return;
        }

        if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
            showError('Description must not exceed 500 characters.');
            return;
        }

        setLoading(true);
        setNotice({ type: '', message: '' });

        try {
            const response = await fetch(
                `${API_URL.replace(/\/+$/, '')}/api/request-feature`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        user_name: trimmedName,
                        user_email: trimmedEmail,
                        user_phone: trimmedPhone || '',
                        user_request_feature: trimmedMessage,
                    }),
                }
            );

            const result = await response.json().catch(() => null);

            if (!response.ok || !result?.success) {
                throw new Error(
                    result?.message ||
                    'Unable to submit your request. Please try again.'
                );
            }

            setNotice({
                type: 'success',
                message: result.message || 'Your request was submitted successfully!',
            });

            setFormData({
                name: '',
                email: '',
                phone: '',
                message: '',
            });
        } catch (error) {
            console.error('Feature request submission error:', error.message);

            showError(
                error.message === 'Failed to fetch'
                    ? 'Unable to connect to the server. Please try again later.'
                    : error.message || 'Something went wrong. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="request-feature-page">
            <div className="request-feature-container">
                <div className="request-feature-header">
                    <div className="request-feature-icon" aria-hidden="true">
                        <svg
                            viewBox="0 0 24 24"
                            width="22"
                            height="22"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                        </svg>
                    </div>

                    <h1>Request a Feature</h1>

                    <p>
                        Have an idea for a tool or feature you'd like to see on DailyTools?
                        Tell us what would make your workflow easier.
                    </p>
                </div>

                <div className="request-feature-card">
                    <form onSubmit={handleSubmit} noValidate>
                        {notice.message && (
                            <div
                                className={`request-alert request-alert-${notice.type}`}
                                role={notice.type === 'error' ? 'alert' : 'status'}
                                aria-live="polite"
                            >
                                <span className="request-alert-icon" aria-hidden="true">
                                    {notice.type === 'error' ? '!' : '✓'}
                                </span>

                                <span className="request-alert-message">
                                    {notice.message}
                                </span>

                                <button
                                    type="button"
                                    className="request-alert-close"
                                    onClick={() => setNotice({ type: '', message: '' })}
                                    aria-label="Dismiss notification"
                                >
                                    ×
                                </button>
                            </div>
                        )}

                        <div className="request-form-row">
                            <div className="request-form-group">
                                <label htmlFor="feature-name">
                                    Name <span>*</span>
                                </label>

                                <input
                                    id="feature-name"
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="Enter your name"
                                    maxLength={50}
                                    required
                                />
                            </div>

                            <div className="request-form-group">
                                <label htmlFor="feature-email">
                                    Email <span>*</span>
                                </label>

                                <input
                                    id="feature-email"
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    maxLength={150}
                                    required
                                />
                            </div>
                        </div>

                        <div className="request-form-group">
                            <label htmlFor="feature-phone">
                                Phone Number <small>(Optional)</small>
                            </label>

                            <input
                                id="feature-phone"
                                type="tel"
                                inputMode="numeric"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="Enter your 10-digit phone number"
                                maxLength={10}
                            />
                        </div>

                        <div className="request-form-group">
                            <div className="request-message-label">
                                <label htmlFor="feature-message">
                                    Feature Request <span>*</span>
                                </label>

                                <span className="request-character-count">
                                    {formData.message.length}/{MAX_MESSAGE_LENGTH}
                                </span>
                            </div>

                            <textarea
                                id="feature-message"
                                name="message"
                                value={formData.message}
                                onChange={handleChange}
                                placeholder="Describe the tool or feature you'd like us to add..."
                                maxLength={MAX_MESSAGE_LENGTH}
                                rows={7}
                                required
                            />
                        </div>

                        <div className="request-form-footer">
                            <p>
                                Your feedback helps us decide what to build next.
                            </p>

                            <button
                                type="submit"
                                className="request-submit-button"
                                disabled={loading}
                            >
                                <span>{loading ? 'Submitting...' : 'Send Request'}</span>

                                {!loading && (
                                    <svg
                                        viewBox="0 0 24 24"
                                        width="17"
                                        height="17"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <path d="m22 2-7 20-4-9-9-4Z" />
                                        <path d="M22 2 11 13" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                <p className="request-feature-note">
                    Please don't include passwords, payment information, or other
                    sensitive information in your request.
                </p>
            </div>
        </div>
    );
};

export default RequestFeature;
