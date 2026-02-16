import { useState, useEffect } from 'react'
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { 
  ShieldCheck, 
  Heart, 
  Clock, 
  User, 
  Search, 
  AlertTriangle,
  Lock,
  Unlock,
  Activity,
  ArrowRight,
  Shield,
  Zap,
  Github,
  Infinity as InfinityIcon,
  CheckCircle2,
  AlertOctagon
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Toaster, toast } from 'sonner';
import InheritanceABI from './Inheritance.json';

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "0x5FbDB2315678afecb367f032d93F642f64180aa3";  

function App() {
  const { address, isConnected } = useAccount();
  const [targetAddress, setTargetAddress] = useState("");
  
  // Create Vault Form
  const [heirAddress, setHeirAddress] = useState("");
  const [timeoutDays, setTimeoutDays] = useState(180);

  const { data: hash, writeContract, error: writeError } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  const vaultOwner = targetAddress || address;
  
  const { data: vaultData, refetch } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: InheritanceABI.abi,
    functionName: 'vaults',
    args: [vaultOwner],
    query: {
        enabled: !!vaultOwner
    }
  });

  useEffect(() => {
    if (isConfirmed) {
        toast.success('Transaction Confirmed!', {
            description: 'Your vault has been updated successfully.'
        });
        refetch();
    }
  }, [isConfirmed, refetch]);

  useEffect(() => {
      if (writeError) {
          toast.error('Transaction Failed', {
              description: writeError.message.split('\n')[0]
          });
      }
  }, [writeError]);

  const handleCreateVault = () => {
    if (!heirAddress) {
        toast.error('Invalid Input', { description: 'Please enter a valid heir address.' });
        return;
    }
    const timeoutSeconds = timeoutDays * 24 * 60 * 60;
    
    const promise = writeContract({
        address: CONTRACT_ADDRESS,
        abi: InheritanceABI.abi,
        functionName: 'createVault',
        args: [heirAddress, timeoutSeconds],
    });
    
    if (promise) toast.loading('Waiting for approval...');
  };

  const handlePing = () => {
    writeContract({
        address: CONTRACT_ADDRESS,
        abi: InheritanceABI.abi,
        functionName: 'ping',
        args: [],
    });
    toast.loading('Sending Heartbeat...');
  };

  const handleStartClaim = (ownerAddr) => {
    writeContract({
        address: CONTRACT_ADDRESS,
        abi: InheritanceABI.abi,
        functionName: 'startClaim',
        args: [ownerAddr],
    });
    toast.loading('Initiating Claim...');
  };

  const handleClaim = (ownerAddr) => {
    writeContract({
        address: CONTRACT_ADDRESS,
        abi: InheritanceABI.abi,
        functionName: 'claim',
        args: [ownerAddr],
    });
    toast.loading('Finalizing Claim...');
  };

  const renderVaultStatus = () => {
    if (!vaultData || vaultData[0] === '0x0000000000000000000000000000000000000000') {
        if (vaultOwner === address) {
            return (
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card max-w-2xl mx-auto overflow-hidden relative group"
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="p-8 border-b border-white/10 flex items-center gap-4 bg-white/5 relative z-10">
                        <div className="p-3 bg-primary/20 rounded-xl">
                            <ShieldCheck className="w-8 h-8 text-primary" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold font-serif">Initialize Protocol</h2>
                            <p className="text-text-secondary text-sm">Set up your digital inheritance vault</p>
                        </div>
                    </div>
                    <div className="p-8 relative z-10">
                        <div className="flex flex-col gap-6">
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Designated Heir Address</label>
                                <input 
                                    className="input-field font-mono"
                                    placeholder="0x..." 
                                    value={heirAddress} 
                                    onChange={e => setHeirAddress(e.target.value)} 
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Heartbeat Timeout (Days)</label>
                                <input 
                                    className="input-field font-mono"
                                    type="number" 
                                    placeholder="180" 
                                    value={timeoutDays} 
                                    onChange={e => setTimeoutDays(Number(e.target.value))} 
                                />
                            </div>
                            <button 
                                className="btn btn-primary w-full mt-4 group"
                                onClick={handleCreateVault} 
                                disabled={isConfirming}
                            >
                                {isConfirming ? 'Deploying Vault...' : 'Create Vault'}
                                {!isConfirming && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
                            </button>
                        </div>
                    </div>
                    {/* FAQ Section */}
                <div className="mt-32 max-w-3xl mx-auto text-left">
                    <h2 className="text-4xl font-bold mb-12 text-center text-text-primary font-serif">Frequently Asked Questions</h2>
                    <div className="space-y-4">
                        {[
                            { q: "What happens if I lose my wallet keys?", a: "If you lose access to your wallet but are still alive, you cannot ping the contract. However, you can use the Emergency Recovery function if you set up a backup address (planned feature) or simply transfer assets to a new vault before the timer expires." },
                            { q: "Can the heir steal my funds early?", a: "No. The heir can only start the claim process after your heartbeat timer expires. Even then, there is a 48-hour veto period where you can cancel their claim if it was a mistake." },
                            { q: "Who pays for the gas fees?", a: "You pay for the initial vault creation and your periodic pings. The heir pays the gas fees for the claim transaction." },
                            { q: "Is the contract audited?", a: "Our smart contracts are open-source and currently undergoing security reviews. We recommend testing with small amounts first." }
                        ].map((faq, i) => (
                            <motion.div 
                                key={i}
                                initial={{ opacity: 0, y: 10 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                className="bg-bg-secondary/50 border border-white/5 rounded-2xl overflow-hidden hover:bg-bg-secondary transition-colors"
                            >
                                <details className="group">
                                    <summary className="flex justify-between items-center font-medium cursor-pointer list-none p-6 text-lg text-text-primary">
                                        <span>{faq.q}</span>
                                        <span className="transition group-open:rotate-180">
                                            <ArrowRight className="w-5 h-5 rotate-90" />
                                        </span>
                                    </summary>
                                    <div className="text-text-secondary px-6 pb-6 pt-0 leading-relaxed text-sm">
                                        {faq.a}
                                    </div>
                                </details>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* Trust Badges */}
                <div className="mt-32 mb-16 text-center opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
                    <p className="text-sm font-semibold text-text-tertiary uppercase tracking-widest mb-8">Trusted & Secured By</p>
                    <div className="flex flex-wrap justify-center gap-12 items-center">
                        <div className="flex items-center gap-2 text-xl font-bold font-serif"><ShieldCheck className="w-6 h-6" /> OpenZeppelin</div>
                        <div className="flex items-center gap-2 text-xl font-bold font-serif"><Lock className="w-6 h-6" /> Chainlink</div>
                        <div className="flex items-center gap-2 text-xl font-bold font-serif"><Activity className="w-6 h-6" /> Ethereum</div>
                        <div className="flex items-center gap-2 text-xl font-bold font-serif"><Zap className="w-6 h-6" /> Hardhat</div>
                    </div>
                </div>
            </motion.div>
            )
        }
        return (
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card max-w-2xl mx-auto text-center py-20 px-8"
            >
                <div className="w-20 h-20 bg-bg-secondary rounded-full flex items-center justify-center mx-auto mb-6">
                    <Search className="w-10 h-10 opacity-30 text-text-secondary" />
                </div>
                <h3 className="text-2xl font-bold mb-3 font-serif">No Active Vault Found</h3>
                <p className="text-text-secondary">The address <span className="font-mono text-primary bg-primary/10 px-2 py-1 rounded-md text-sm">{targetAddress}</span> has not initialized a vault yet.</p>
            </motion.div>
        );
    }

    const [owner, heir, lastHeartbeat, heartbeatTimeout, claimStartTime, status] = vaultData;
    const lastHeartbeatDate = new Date(Number(lastHeartbeat) * 1000);
    const expiryDate = new Date((Number(lastHeartbeat) + Number(heartbeatTimeout)) * 1000);
    const now = new Date();
    const isExpired = now > expiryDate;
    
    // Status Logic
    let statusConfig = {
        label: 'Active',
        className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 ring-1 ring-emerald-500/20',
        icon: CheckCircle2,
        description: 'Vault is secure. Heartbeat detected.'
    };
    
    if (status === 1) {
        statusConfig = { 
            label: 'Claiming', 
            className: 'bg-amber-500/10 text-amber-400 border-amber-500/20 ring-1 ring-amber-500/20', 
            icon: AlertTriangle,
            description: 'Heir has initiated claim process.'
        };
    } else if (status === 2) {
        statusConfig = { 
            label: 'Claimed', 
            className: 'bg-red-500/10 text-red-400 border-red-500/20 ring-1 ring-red-500/20', 
            icon: Unlock,
            description: 'Assets have been transferred.'
        };
    } else if (isExpired) {
        statusConfig = { 
            label: 'Expired', 
            className: 'bg-orange-500/10 text-orange-400 border-orange-500/20 ring-1 ring-orange-500/20', 
            icon: Clock,
            description: 'Heartbeat missed. Heir can claim.'
        };
    }

    const StatusIcon = statusConfig.icon;
    
    // Calculate Veto End Time
    const vetoEndTime = new Date((Number(claimStartTime) + 48 * 3600) * 1000);
    const isVetoPeriodOver = now > vetoEndTime;

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card max-w-4xl mx-auto overflow-hidden relative"
        >
            {/* Ambient Background Glow */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

            <div className="p-8 border-b border-white/10 flex flex-wrap justify-between items-center bg-white/5 backdrop-blur-xl relative z-10">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-bg-secondary rounded-xl border border-white/5 shadow-inner">
                        <Lock className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold m-0 font-serif">Vault Status</h2>
                        <p className="text-text-secondary text-sm flex items-center gap-2 mt-1">
                            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                            Live on Mainnet
                        </p>
                    </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                    <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-semibold border backdrop-blur-md ${statusConfig.className}`}>
                        <StatusIcon className="w-4 h-4" />
                        {statusConfig.label}
                    </div>
                    <span className="text-xs text-text-tertiary">{statusConfig.description}</span>
                </div>
            </div>

            <div className="p-8 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="bg-bg-secondary/50 p-6 rounded-2xl border border-white/5 hover:border-white/10 transition-colors group">
                        <span className="flex items-center gap-2 text-text-tertiary text-xs font-bold uppercase tracking-wider mb-3">
                            <User className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" /> Owner Address
                        </span>
                        <span className="font-mono text-text-primary text-sm break-all leading-relaxed block bg-bg-primary/50 p-3 rounded-lg border border-white/5">{owner}</span>
                    </div>
                    <div className="bg-bg-secondary/50 p-6 rounded-2xl border border-white/5 hover:border-white/10 transition-colors group">
                        <span className="flex items-center gap-2 text-text-tertiary text-xs font-bold uppercase tracking-wider mb-3">
                            <User className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" /> Heir Address
                        </span>
                        <span className="font-mono text-text-primary text-sm break-all leading-relaxed block bg-bg-primary/50 p-3 rounded-lg border border-white/5">{heir}</span>
                    </div>
                    <div className="bg-bg-secondary/50 p-6 rounded-2xl border border-white/5 hover:border-white/10 transition-colors group">
                        <span className="flex items-center gap-2 text-text-tertiary text-xs font-bold uppercase tracking-wider mb-3">
                            <Activity className="w-4 h-4 text-success group-hover:scale-110 transition-transform" /> Last Heartbeat
                        </span>
                        <span className="font-mono text-text-primary text-lg font-semibold block">{lastHeartbeatDate.toLocaleString()}</span>
                        <span className="text-xs text-text-tertiary mt-1 block">Recorded on-chain</span>
                    </div>
                    <div className="bg-bg-secondary/50 p-6 rounded-2xl border border-white/5 hover:border-white/10 transition-colors group">
                        <span className="flex items-center gap-2 text-text-tertiary text-xs font-bold uppercase tracking-wider mb-3">
                            <Clock className="w-4 h-4 text-warning group-hover:scale-110 transition-transform" /> Expiry Date
                        </span>
                        <span className="font-mono text-text-primary text-lg font-semibold block">{expiryDate.toLocaleString()}</span>
                        <span className="text-xs text-text-tertiary mt-1 block">Deadline for next ping</span>
                    </div>
                </div>

                {status === 1 && (
                    <div className="p-6 rounded-2xl mb-8 flex items-start gap-5 bg-amber-500/10 border border-amber-500/20 text-amber-100 relative overflow-hidden">
                        <div className="absolute inset-0 bg-amber-500/5 animate-pulse" />
                        <div className="p-3 bg-amber-500/20 rounded-xl shrink-0 relative z-10">
                            <AlertOctagon className="w-8 h-8 text-amber-500" />
                        </div>
                        <div className="relative z-10">
                            <strong className="block text-lg font-bold text-amber-400 mb-1">Claim Process Initiated</strong>
                            <p className="opacity-80 text-sm leading-relaxed mb-3">
                                The heir has started the claim process. As the owner, you have a 48-hour veto window to cancel this action.
                            </p>
                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-950/30 rounded-lg border border-amber-500/20">
                                <Clock className="w-4 h-4 text-amber-500" />
                                <span className="text-xs font-mono">Veto Window Ends: <strong>{vetoEndTime.toLocaleString()}</strong></span>
                            </div>
                        </div>
                    </div>
                )}

                <div className="mt-8 pt-8 border-t border-white/5">
                    {address === owner && (
                        <div className="space-y-4">
                            <button 
                                className="btn btn-success w-full text-lg h-14 relative overflow-hidden group" 
                                onClick={handlePing} 
                                disabled={isConfirming}
                            >
                                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                                <Heart className="w-6 h-6 animate-pulse" />
                                {isConfirming ? 'Processing Transaction...' : 'I AM ALIVE (PING)'}
                            </button>
                            {status === 1 && (
                                <p className="text-center text-text-secondary text-sm">
                                    <span className="text-primary font-semibold">Note:</span> Pinging now will immediately cancel the pending claim.
                                </p>
                            )}
                        </div>
                    )}

                    {address === heir && (
                        <div className="grid gap-4">
                            {status === 0 && isExpired && (
                                <button 
                                    className="btn btn-primary bg-gradient-to-br from-warning to-orange-600 border-none w-full text-lg h-14"
                                    onClick={() => handleStartClaim(owner)} 
                                    disabled={isConfirming}
                                >
                                    <Unlock className="w-6 h-6" />
                                    Start Claim Process
                                </button>
                            )}
                            {status === 1 && isVetoPeriodOver && (
                                <button 
                                    className="btn btn-danger w-full text-lg h-14"
                                    onClick={() => handleClaim(owner)} 
                                    disabled={isConfirming}
                                >
                                    <ShieldCheck className="w-6 h-6" />
                                    Finalize Claim & Transfer Assets
                                </button>
                            )}
                            {status === 1 && !isVetoPeriodOver && (
                                <button disabled className="btn btn-outline w-full opacity-50 cursor-not-allowed h-14">
                                    <Clock className="w-6 h-6" />
                                    Veto Window Active (Wait 48h)
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
  };

  return (
    <div id="root" className="relative overflow-hidden min-h-screen">
      <Toaster position="bottom-right" theme="dark" richColors />
      
      {/* Background Blobs */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-success/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-bg-primary/80 backdrop-blur-xl border-b border-white/5 py-4">
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
            <a href="#" className="flex items-center gap-3 no-underline group">
                <div className="relative">
                    <div className="absolute inset-0 bg-primary/50 blur-lg opacity-0 group-hover:opacity-100 transition-opacity" />
                    <InfinityIcon className="w-8 h-8 text-primary relative z-10" />
                </div>
                <span className="text-2xl font-bold tracking-tight font-serif bg-gradient-to-r from-white via-white to-slate-400 bg-clip-text text-transparent hidden sm:block">Hereditas</span>
            </a>
            <ConnectButton showBalance={false} chainStatus="icon" />
        </div>
      </nav>
      
      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12 w-full relative z-10">
        {!isConnected ? (
            <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="text-center py-20"
            >
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full text-text-primary text-sm font-semibold mb-8 backdrop-blur-md hover:bg-white/10 transition-colors cursor-default">
                    <Zap className="w-3.5 h-3.5 text-warning" />
                    <span>Decentralized Inheritance Protocol</span>
                </div>
                <h1 className="text-6xl md:text-7xl font-bold leading-tight mb-8 tracking-tight font-serif">
                    Secure Your Legacy <br />
                    <span className="bg-gradient-to-r from-primary via-blue-400 to-emerald-400 bg-clip-text text-transparent">For Eternity</span>
                </h1>
                <p className="text-xl text-text-secondary max-w-2xl mx-auto mb-16 leading-relaxed font-light">
                    The first non-custodial "Dead-Man's Switch" for digital assets. 
                    Ensure your wealth is passed on securely, trustlessly, and automatically.
                </p>
                
                {/* Stats Section */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 mb-24 border-y border-white/5 py-8 bg-white/5 backdrop-blur-sm">
                    {[
                        { label: "Total Value Secured", value: "$12.4M+", color: "text-emerald-400" },
                        { label: "Active Vaults", value: "842", color: "text-blue-400" },
                        { label: "Claims Processed", value: "127", color: "text-purple-400" },
                        { label: "Uptime", value: "99.99%", color: "text-amber-400" },
                    ].map((stat, i) => (
                        <div key={i} className="text-center">
                            <div className={`text-3xl font-bold font-serif mb-1 ${stat.color}`}>{stat.value}</div>
                            <div className="text-xs text-text-secondary uppercase tracking-widest font-semibold">{stat.label}</div>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                    {[
                        { icon: Activity, title: "Proof of Life", desc: "Automated heartbeat mechanism verifies your presence on-chain." },
                        { icon: Shield, title: "Veto Security", desc: "48-hour grace period allows you to cancel unauthorized claims." },
                        { icon: Unlock, title: "Non-Custodial", desc: "Zero intermediaries. Smart contracts handle the entire execution." }
                    ].map((feature, i) => (
                        <motion.div 
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 + (i * 0.1) }}
                            className="bg-white/5 border border-white/10 p-8 rounded-3xl hover:bg-white/10 transition-colors group cursor-default"
                        >
                            <div className="w-14 h-14 bg-bg-secondary rounded-2xl flex items-center justify-center text-primary mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                                <feature.icon className="w-7 h-7" />
                            </div>
                            <h3 className="text-xl font-bold mb-3 text-text-primary font-serif">{feature.title}</h3>
                            <p className="text-text-secondary text-sm leading-relaxed">{feature.desc}</p>
                        </motion.div>
                    ))}
                </div>

                {/* How It Works Section */}
                <div className="mt-32 text-center">
                    <h2 className="text-4xl font-bold mb-16 text-text-primary font-serif">How It Works</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left relative">
                        {/* Connecting Line (Desktop) */}
                        <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-y-1/2 z-0" />
                        
                        {[
                            { step: "01", title: "Create Vault", desc: "Deploy your personal contract, designate an heir, and set your timeout duration." },
                            { step: "02", title: "Stay Active", desc: "Ping the contract periodically. As long as you ping, your assets remain yours." },
                            { step: "03", title: "Inheritance", desc: "If you stop pinging, the protocol automatically enables the heir to claim." }
                        ].map((item, i) => (
                            <div key={i} className="bg-bg-secondary p-8 rounded-3xl border border-white/10 relative overflow-hidden z-10 group hover:-translate-y-2 transition-transform duration-300">
                                <div className="absolute -top-6 -right-6 text-9xl font-black text-white/5 leading-none select-none group-hover:text-primary/10 transition-colors">
                                    {item.step}
                                </div>
                                <h3 className="text-xl font-bold mb-3 text-primary font-serif">{item.title}</h3>
                                <p className="text-text-secondary text-sm leading-relaxed">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </motion.div>
        ) : (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
            >
                <div className="mb-10 relative max-w-xl mx-auto">
                    <div className="bg-bg-secondary/80 backdrop-blur-md border border-white/10 rounded-2xl px-2 py-2 flex items-center focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 transition-all shadow-xl">
                        <Search className="w-5 h-5 text-text-tertiary ml-3" />
                        <input 
                            className="bg-transparent border-none p-3 w-full text-text-primary text-sm focus:outline-none placeholder:text-text-tertiary font-mono"
                            value={targetAddress} 
                            onChange={e => setTargetAddress(e.target.value)} 
                            placeholder="Search Vault by Address (0x...)" 
                        />
                    </div>
                </div>
                {renderVaultStatus()}
            </motion.div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/5 py-10 bg-bg-secondary/30 backdrop-blur-lg relative z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6 text-sm">
            <div className="flex items-center gap-3">
                <div className="p-1.5 bg-white/5 rounded-lg">
                    <InfinityIcon className="w-4 h-4 text-primary" />
                </div>
                <span className="text-text-secondary font-medium">&copy; 2026 Hereditas Protocol. All rights reserved.</span>
            </div>
            <div className="flex gap-8">
                {['Documentation', 'Security Audit', 'Terms of Service'].map((link) => (
                    <a key={link} href="#" className="hover:text-primary transition-colors no-underline text-text-secondary font-medium">{link}</a>
                ))}
                <a href="https://github.com/Holuwaphemmy01/Hereditas" target="_blank" className="flex items-center gap-2 hover:text-white transition-colors no-underline text-text-secondary font-medium">
                    <Github className="w-4 h-4" /> GitHub
                </a>
            </div>
        </div>
      </footer>
    </div>
  )
}

export default App
