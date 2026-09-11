import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/shared/apiClient';

const EMPTY_FORM = {
    current_password: '',
    password: '',
    password_confirmation: '',
};

function firstValidationMessage(error) {
    const errors = error?.payload?.errors;
    if (!errors || typeof errors !== 'object') {
        return error?.message || 'Failed to update password.';
    }

    const firstMessages = Object.values(errors)[0];

    return Array.isArray(firstMessages) && firstMessages.length
        ? firstMessages[0]
        : error?.message || 'Failed to update password.';
}

function SettingsPage() {
    const [form, setForm] = useState(EMPTY_FORM);
    const [usdToBdtRate, setUsdToBdtRate] = useState('120');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [rateMessage, setRateMessage] = useState('');
    const [rateError, setRateError] = useState('');
    const companySettingsQuery = useQuery({
        queryKey: ['company-settings'],
        queryFn: () => apiRequest('/api/company-settings', { method: 'GET', auth: true }),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const updateRateMutation = useMutation({
        mutationFn: () => apiRequest('/api/company-settings', {
            method: 'PATCH',
            auth: true,
            body: { usd_to_bdt_rate: Number(usdToBdtRate) },
        }),
        onSuccess: (payload) => {
            setUsdToBdtRate(String(payload?.data?.usd_to_bdt_rate ?? usdToBdtRate));
            setRateError('');
            setRateMessage(payload?.message || 'Currency conversion rate updated successfully.');
        },
        onError: (err) => {
            setRateMessage('');
            setRateError(firstValidationMessage(err));
        },
    });
    const updatePasswordMutation = useMutation({
        mutationFn: () => apiRequest('/api/profile/password', {
            method: 'POST',
            auth: true,
            body: form,
        }),
        onSuccess: (payload) => {
            setForm(EMPTY_FORM);
            setError('');
            setMessage(payload?.message || 'Password updated successfully.');
        },
        onError: (err) => {
            setMessage('');
            setError(firstValidationMessage(err));
        },
    });

    useEffect(() => {
        const rate = companySettingsQuery.data?.data?.usd_to_bdt_rate;

        if (rate !== null && rate !== undefined && rate !== '') {
            setUsdToBdtRate(String(rate));
        }
    }, [companySettingsQuery.data]);

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setMessage('');
        setError('');
        updatePasswordMutation.mutate();
    };

    const onRateSubmit = (event) => {
        event.preventDefault();
        setRateMessage('');
        setRateError('');
        updateRateMutation.mutate();
    };

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <h1 className="text-3xl font-extrabold">Settings</h1>
                </div>
            </section>

            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <h2 className="text-xl font-bold">Currency Conversion</h2>
                    <p className="text-sm text-base-content/70">
                        Used to convert USD order amounts into BDT on the dashboard.
                    </p>

                    {rateMessage ? <div className="alert alert-success py-2 text-sm">{rateMessage}</div> : null}
                    {rateError || companySettingsQuery.error ? (
                        <div className="alert alert-error py-2 text-sm">
                            {rateError || companySettingsQuery.error?.message}
                        </div>
                    ) : null}

                    <form className="grid gap-4" onSubmit={onRateSubmit}>
                        <label className="form-control w-full">
                            <span className="label-text mb-2">USD to BDT Rate</span>
                            <div className="join w-full">
                                <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">1 USD =</span>
                                <input
                                    type="number"
                                    min="0.000001"
                                    step="any"
                                    className="input join-item input-bordered w-full"
                                    value={usdToBdtRate}
                                    onChange={(event) => setUsdToBdtRate(event.target.value)}
                                    required
                                />
                                <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">BDT</span>
                            </div>
                        </label>

                        <div>
                            <button
                                type="submit"
                                className="btn btn-success"
                                disabled={companySettingsQuery.isLoading || updateRateMutation.isPending}
                            >
                                {updateRateMutation.isPending ? 'Saving...' : 'Save Conversion Rate'}
                            </button>
                        </div>
                    </form>
                </div>
            </section>

            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <h2 className="text-xl font-bold">Change Password</h2>

                    {message ? <div className="alert alert-success py-2 text-sm">{message}</div> : null}
                    {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}

                    <form className="grid gap-4" onSubmit={onSubmit}>
                        <label className="form-control w-full">
                            <span className="label-text mb-2">Current Password</span>
                            <input
                                type="password"
                                name="current_password"
                                className="input input-bordered w-full"
                                value={form.current_password}
                                onChange={onFieldChange}
                                autoComplete="current-password"
                            />
                        </label>

                        <label className="form-control w-full">
                            <span className="label-text mb-2">New Password</span>
                            <input
                                type="password"
                                name="password"
                                className="input input-bordered w-full"
                                value={form.password}
                                onChange={onFieldChange}
                                autoComplete="new-password"
                            />
                        </label>

                        <label className="form-control w-full">
                            <span className="label-text mb-2">Confirm New Password</span>
                            <input
                                type="password"
                                name="password_confirmation"
                                className="input input-bordered w-full"
                                value={form.password_confirmation}
                                onChange={onFieldChange}
                                autoComplete="new-password"
                            />
                        </label>

                        <div>
                            <button type="submit" className="btn btn-success" disabled={updatePasswordMutation.isPending}>
                                {updatePasswordMutation.isPending ? 'Updating...' : 'Update Password'}
                            </button>
                        </div>
                    </form>
                </div>
            </section>
        </div>
    );
}

export default SettingsPage;
