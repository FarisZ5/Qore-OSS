import React from 'react';
import { User, Target, Activity } from 'lucide-react';
import { Client } from '../../../data/mockClients';

interface ClientCardProps {
  client: Client;
  onClick: (client: Client) => void;
}

export default function ClientCard({ client, onClick }: ClientCardProps) {
  return (
    <div 
      onClick={() => onClick(client)}
      className="group cursor-pointer rounded-2xl bg-white dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 shadow-sm p-5 transition-all hover:shadow-md hover:border-black/20 dark:hover:border-white/20"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-full bg-gray-50 dark:bg-[#171717] flex items-center justify-center border border-black/10 dark:border-white/10 text-gray-900 dark:text-white font-instrument text-xl">
            {client.fullName.charAt(0)}
          </div>
          <div>
            <h3 className="font-inter font-medium text-gray-900 dark:text-white group-hover:text-black dark:group-hover:text-gray-200 transition-colors">{client.fullName}</h3>
            <p className="text-sm text-[#6F6F6F] dark:text-gray-400 font-inter">{client.email}</p>
          </div>
        </div>
        <span className={`text-xs px-2.5 py-1 rounded-full font-inter ${client.status === 'Active' ? 'bg-green-100/50 text-green-700 border border-green-200/50' : 'bg-gray-100/50 text-gray-600 border border-gray-200/50'}`}>
          {client.status}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-black/10 dark:border-white/10">
        <div className="flex flex-col">
          <span className="text-xs text-[#6F6F6F] dark:text-gray-400 flex items-center gap-1 font-inter mb-1">
            <Target size={12} /> Goal
          </span>
          <span className="text-sm font-medium text-gray-900 dark:text-white">{client.goal}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs text-[#6F6F6F] dark:text-gray-400 flex items-center gap-1 font-inter mb-1">
            <Activity size={12} /> Target Wt
          </span>
          <span className="text-sm font-medium text-gray-900 dark:text-white">{client.targetWeight} lbs</span>
        </div>
      </div>
    </div>
  );
}
