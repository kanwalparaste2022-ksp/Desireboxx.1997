import React, { useState } from 'react';
import { COMPETITOR_MATRIX } from '../utils/catalog.ts';

export const CompetitorComparison: React.FC = () => {
  const [selectedPlatform, setSelectedPlatform] = useState<string>('All');

  const filtered =
    selectedPlatform === 'All'
      ? COMPETITOR_MATRIX
      : COMPETITOR_MATRIX.filter((r) => r.isDesireBoxx || r.platform === selectedPlatform);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold" style={{ color: 'var(--dbx-text)' }}>
            Interactive Marketplace Competitor Comparison
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--dbx-text-muted)' }}>
            Side-by-side comparison showing how DesireBoxx unifies website source code, software, graphics, and digital education—while clearly distinguishing publicly verified competitor positioning from DesireBoxx’s proposed architecture.
          </p>
        </div>

        <label className="space-y-1 text-xs shrink-0">
          <span className="block" style={{ color: 'var(--dbx-text-muted)' }}>Compare DesireBoxx vs:</span>
          <select
            aria-label="Filter competitor comparison"
            value={selectedPlatform}
            onChange={(e) => setSelectedPlatform(e.target.value)}
            className="px-3 py-2.5 rounded-lg border text-sm bg-transparent cursor-pointer"
            style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
          >
            <option value="All" className="bg-[#1f1f1f] text-white">All 10 Competitors</option>
            {COMPETITOR_MATRIX.filter((r) => !r.isDesireBoxx).map((r) => (
              <option key={r.platform} value={r.platform} className="bg-[#1f1f1f] text-white">
                {r.platform}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="overflow-x-auto rounded-2xl border" style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}>
        <table className="w-full text-left text-xs border-collapse min-w-[960px]">
          <thead>
            <tr className="border-b" style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}>
              <th className="p-4 font-semibold">Platform & Data Basis</th>
              <th className="p-4 font-semibold">Marketplace Focus</th>
              <th className="p-4 font-semibold">Digital Product Scope</th>
              <th className="p-4 font-semibold">Website & Source Code</th>
              <th className="p-4 font-semibold">Seller Analytics</th>
              <th className="p-4 font-semibold">Global Payouts</th>
              <th className="p-4 font-semibold">Fees & Commissions</th>
              <th className="p-4 font-semibold">Discovery & Buyer UX</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--dbx-border)' }}>
            {filtered.map((row) => (
              <tr
                key={row.platform}
                style={
                  row.isDesireBoxx
                    ? { backgroundColor: 'var(--dbx-secondary-soft)', color: 'var(--dbx-secondary-ink)' }
                    : { color: 'var(--dbx-text-muted)' }
                }
              >
                <td className="p-4 align-top">
                  <p className="font-display text-sm font-bold" style={{ color: row.isDesireBoxx ? 'var(--dbx-secondary-ink)' : 'var(--dbx-text)' }}>
                    {row.platform}
                  </p>
                  <p className="text-[11px] mt-0.5 opacity-80">{row.dataBasis}</p>
                </td>
                <td className="p-4 align-top leading-relaxed">{row.marketplaceFocus}</td>
                <td className="p-4 align-top leading-relaxed">{row.digitalProductAvailability}</td>
                <td className="p-4 align-top leading-relaxed">{row.websiteSourceCodeSelling}</td>
                <td className="p-4 align-top leading-relaxed">{row.sellerDashboardAndAnalytics}</td>
                <td className="p-4 align-top leading-relaxed">{row.withdrawalAndGlobalPayments}</td>
                <td className="p-4 align-top leading-relaxed">{row.feesAndCommissions}</td>
                <td className="p-4 align-top leading-relaxed">{row.productDiscoveryAndBuyerUx}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
