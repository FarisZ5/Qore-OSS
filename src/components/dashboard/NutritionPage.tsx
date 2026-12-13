import React from 'react';
import { UtensilsCrossed, Sparkles } from 'lucide-react';

export default function NutritionPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-6 animate-fade-rise">
      {/* Icon */}
      <div className="relative mb-8">
        <div className="w-24 h-24 rounded-3xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 flex items-center justify-center">
          <UtensilsCrossed size={40} className="text-[#000] dark:text-white" />
        </div>
        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-black dark:bg-white flex items-center justify-center shadow-lg">
          <Sparkles size={14} className="text-white dark:text-black" />
        </div>
      </div>

      {/* Text */}
      <h1 className="font-instrument text-4xl md:text-5xl text-[#000] dark:text-white tracking-tight text-center mb-4">
        Coming Soon
      </h1>
      <p className="text-[#6F6F6F] dark:text-gray-400 text-base md:text-lg text-center max-w-md leading-relaxed font-inter mb-2">
        Nutrition & Meal Planning is currently being built. Create meal templates, track macros, and assign plans to clients.
      </p>
      <p className="text-[#999] dark:text-gray-500 text-sm text-center max-w-sm font-inter mb-10">
        We'll notify you as soon as it's ready.
      </p>



      {/* Feature Pills */}
      <div className="flex flex-wrap items-center justify-center gap-3 mt-12">
        {['Meal Templates', 'Macro Tracking', 'Client Assignments', 'PDF Export'].map((feature) => (
          <span
            key={feature}
            className="px-4 py-2 rounded-full text-xs font-semibold bg-black/5 dark:bg-white/5 text-[#6F6F6F] dark:text-gray-400 border border-black/5 dark:border-white/5"
          >
            {feature}
          </span>
        ))}
      </div>
    </div>
  );
}
