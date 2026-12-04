import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Factory, ShieldCheck, Truck } from 'lucide-react';
import { toast } from 'sonner';

export const LandingPage: React.FC = () => {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.includes('@') || !contactMessage.trim()) {
      toast.error('Please enter your name, a valid email address, and inquiry details.');
      return;
    }
    setSubmitted(true);
    toast.success('Inquiry recorded for demonstration preview. No external email was transmitted.');
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            SwarnaBake Foods
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#products" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Products
            </a>
            <a href="#facilities" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Facilities
            </a>
            <a href="#erp-platform" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              ERP Platform
            </a>
            <a href="#contact" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          <div className="shrink-0">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] transition-colors whitespace-nowrap shrink-0"
            >
              <span>ERP Portal Login</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#1F6FEB] tracking-wide mb-3">
                Multi-Facility Commercial Bakery Manufacturing
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                Precision baking operations from raw grain intake to daily route delivery
              </h1>
              <p className="text-base text-slate-600 mt-5 leading-relaxed max-w-xl">
                SwarnaBake Foods manufactures commercial cakes, biscuits, toasted rusks, and daily breads across two automated plants with over 50 operations specialists, unified by an integrated Bakery Manufacturing ERP.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] transition-colors whitespace-nowrap"
                >
                  <span>Launch Interactive ERP Demo</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#erp-platform"
                  className="inline-flex items-center px-5 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  Explore System Architecture
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/bakery_plant_hero_1796387469555.jpg"
                  alt="Modern commercial bakery manufacturing line with stainless steel rotary rack ovens and conveyor belts"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column Key Capabilities Strip below Hero */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-slate-200">
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">2 Plants</p>
              <p className="text-xs text-slate-600 mt-1">Synchronized manufacturing in Bengaluru &amp; Pune</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">50+ Staff</p>
              <p className="text-xs text-slate-600 mt-1">Rotating morning, evening, and night baking shifts</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">100% FEFO</p>
              <p className="text-xs text-slate-600 mt-1">First-Expiry-First-Out batch picking &amp; shelf-life locks</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">&lt; 2 Sec</p>
              <p className="text-xs text-slate-600 mt-1">Two-way FSSAI lot traceability from supplier to route</p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Categories Showcase */}
      <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-2xl mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Core Manufacturing Product Lines
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Engineered across dedicated rotary rack, tunnel oven, and proofing lines with strict allergen and shelf-life controls.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
              <img
                src="/src/assets/images/bakery_cakes_batch_1796387470636.jpg"
                alt="Freshly baked chocolate and vanilla sponge cakes on stainless steel bakery cooling racks"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 flex-1">
              <p className="text-xs text-slate-500">4–21 Day Shelf Life · Cold &amp; Ambient Lines</p>
              <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">Fresh &amp; Celebration Cakes</h3>
              <p className="text-sm text-slate-600 mt-2">
                Chocolate truffle cakes, vanilla sponge loaves, fruit tea cakes, and pastry boxes produced daily to morning route orders.
              </p>
            </div>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
              <img
                src="/src/assets/images/bakery_biscuits_line_1796387470104.jpg"
                alt="Golden butter cookies and crisp biscuits moving along a stainless steel conveyor belt"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 flex-1">
              <p className="text-xs text-slate-500">60–180 Day Shelf Life · High-Speed Tunnel Ovens</p>
              <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">Biscuits &amp; Cookies</h3>
              <p className="text-sm text-slate-600 mt-2">
                Butter jeera, kaju badam cookies, Marie tea biscuits, whole-wheat digestives, and Osmania bakery assortments.
              </p>
            </div>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
              <img
                src="/src/assets/images/bakery_toast_rusk_1796387470394.jpg"
                alt="Golden milk rusks and sliced bread loaves stacked in commercial bakery trays"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 flex-1">
              <p className="text-xs text-slate-500">5–90 Day Shelf Life · Proofing &amp; Double-Bake</p>
              <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">Toast, Rusks &amp; Daily Bread</h3>
              <p className="text-sm text-slate-600 mt-2">
                Golden milk rusks, cardamom suji toast, puff khari, sandwich loaves, and multigrain breads for wholesale retail.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* Two-Facility Manufacturing Overview */}
      <section id="facilities" className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Dual-Facility Manufacturing Network
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Centralized master recipes and procurement combined with strict plant-level warehouse segregation and inter-facility transit tracking.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 border border-slate-200 rounded-xl bg-[#F6F8FA]">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1F6FEB]">
                <Factory className="w-4 h-4" />
                <span>Facility A · Peenya Industrial Estate, Bengaluru</span>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 mt-2">Fresh Cakes, Breads &amp; Regional Distribution</h3>
              <p className="text-sm text-slate-600 mt-2">
                Operates rotary cake decks, chilled cream finishing rooms, and daily morning dispatch routes across Karnataka retail chains and institutional canteens.
              </p>
              <p className="text-xs text-slate-500 mt-4">
                3 Automated Lines · Dedicated Cold &amp; Ambient Warehouses · FSSAI Licensed
              </p>
            </div>

            <div className="p-6 border border-slate-200 rounded-xl bg-[#F6F8FA]">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1F6FEB]">
                <Factory className="w-4 h-4" />
                <span>Facility B · MIDC Chakan, Pune</span>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 mt-2">Biscuits, Rusks &amp; High-Volume Packaging</h3>
              <p className="text-sm text-slate-600 mt-2">
                Equipped with continuous extrusion biscuit lines, double-bake rusk chambers, and automated BOPP flow-wrap packaging serving Maharashtra distributors.
              </p>
              <p className="text-xs text-slate-500 mt-4">
                3 High-Output Lines · Bulk Silo &amp; Packaging Stores · FSSAI Licensed
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ERP Platform Capabilities */}
      <section id="erp-platform" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Built for Short Shelf-Life Bakery Workflows
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Eliminates paper registers, manual cut-off errors, stale-stock leakage, and unverified cash handovers across 12 operational roles.
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <span>Open 12-Role Demo</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              num: '01.',
              title: 'Order Cut-Off & BOM Explosion',
              desc: 'Locks daily distributor orders at route cut-off time, consolidates net SKU demand, explodes multi-level recipes, and schedules shift work orders.',
            },
            {
              num: '02.',
              title: 'FEFO & Expiry Violation Blocking',
              desc: 'System-enforced First-Expiry-First-Out picking checks customer minimum remaining shelf-life days and blocks expired or quarantined batches.',
            },
            {
              num: '03.',
              title: '2-Way FSSAI Traceability & Recall',
              desc: 'Links supplier raw material lots through GRN and IQC to finished batches and delivery notes, supporting instant batch recall and label generation.',
            },
            {
              num: '04.',
              title: 'Driver PWA, Crates & Cash Control',
              desc: 'Mobile-first Proof of Delivery with simulated offline sync queue, returnable crate ledgers per outlet, and cashier cash reconciliation.',
            },
            {
              num: '05.',
              title: 'Role-Based Recipe Confidentiality',
              desc: 'Floor supervisors view Mixing & Baking instructions while ingredient unit costs and BOM profitability remain restricted to Finance and Ownership.',
            },
            {
              num: '06.',
              title: 'GST Tax Splits & Multi-Plant BI',
              desc: 'Automated CGST/SGST/IGST calculations, simulated IRN previews, and side-by-side facility dashboards for yield, wastage, and receivables.',
            },
          ].map((cap) => (
            <div key={cap.num} className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-mono font-semibold text-[#1F6FEB]">{cap.num}</p>
              <h3 className="font-display text-base font-semibold text-slate-900 mt-1.5">{cap.title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{cap.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact & Demo Inquiry Section */}
      <section id="contact" className="bg-white border-t border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl font-bold text-slate-900">Contact Operations Desk</h2>
              <p className="text-sm text-slate-600 mt-2">
                Interested in reviewing our wholesale distribution capability or exploring the SwarnaBake ERP interactive sandbox?
              </p>

              <div className="mt-6 space-y-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#1F6FEB] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900">Corporate &amp; Bengaluru Plant</p>
                    <p className="text-slate-600">Plot 42, Peenya Industrial Area Phase II, Bengaluru 560058</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Truck className="w-5 h-5 text-[#1F6FEB] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900">Pune Manufacturing Unit</p>
                    <p className="text-slate-600">Sector 4, MIDC Chakan Industrial Estate, Pune 410501</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500 pt-2">
                  Trade Desk: trade@swarnabake.in · +91 80 4120 8800
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              {submitted ? (
                <div className="p-8 border border-emerald-200 bg-emerald-50 rounded-xl">
                  <div className="flex items-center gap-2.5 text-[#1A7F37] font-semibold">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Demo Inquiry Recorded</span>
                  </div>
                  <p className="text-sm text-slate-700 mt-2">
                    Thank you, {contactName}. This form operates in frontend demo mode; to test live workflows, proceed to the interactive ERP portal.
                  </p>
                  <div className="mt-5 flex items-center gap-3">
                    <Link
                      to="/login"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
                    >
                      Enter ERP Demo Portal
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setContactName('');
                        setContactEmail('');
                        setContactOrg('');
                        setContactMessage('');
                      }}
                      className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      Send Another Note
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleInquiry} className="p-6 border border-slate-200 rounded-xl bg-[#F6F8FA] space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name <span className="text-[#CF222E]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="e.g., Arjun Deshmukh"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6FEB]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Work Email <span className="text-[#CF222E]">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="name@company.in"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6FEB]/25"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Company / Distribution Hub</label>
                    <input
                      type="text"
                      value={contactOrg}
                      onChange={(e) => setContactOrg(e.target.value)}
                      placeholder="Organization name"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6FEB]/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Inquiry Details <span className="text-[#CF222E]">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tell us about wholesale requirements or ERP walkthrough questions..."
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6FEB]/25"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] transition-colors"
                  >
                    Submit Inquiry (Demo)
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-slate-900 text-slate-400 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p className="text-slate-200 font-semibold">SwarnaBake Foods Pvt. Ltd. — Bakery Manufacturing &amp; ERP Demo</p>
          <p>Frontend Interactive Demonstration · No confidential records exposed publicly</p>
        </div>
      </footer>
    </div>
  );
};
