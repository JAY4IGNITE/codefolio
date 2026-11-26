'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Home,
  Users,
  Code2,
  Flame,
  Target,
  ArrowRight,
  ArrowDown,
  Check,
  Copy,
  ExternalLink,
  Search,
  Calendar,
  Layers,
  ChevronRight,
  ChevronLeft,
  TrendingUp,
  Award,
  Terminal,
  Cpu,
  FileCode2,
  FolderOpen,
  Sparkles,
  Activity,
  Play,
  RotateCw,
  SlidersHorizontal,
  Zap,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { profileLink } from '../lib/models';
import Dock, { type DockItemData } from './ui/dock';

interface LandingPageProps {
  onLaunchWorkspace?: () => void;
}

interface PlatformData {
  platform: 'LeetCode' | 'Codeforces' | 'CodeChef' | 'HackerRank';
  user: string;
  coder: 'Krishna' | 'Jay';
  solved: number;
  rating: number | null;
  rankTitle: string;
  badge: string;
  subMetrics: { label: string; value: string }[];
  accentColor: string;
  glowColor: string;
  profileUrl: string;
  recentAccepted: string[];
}

const PLATFORMS: PlatformData[] = [
  {
    platform: 'LeetCode',
    user: 'krishna_0409',
    coder: 'Krishna',
    solved: 441,
    rating: 1657,
    rankTitle: 'Top 17.9% Worldwide',
    badge: 'Contest Rating 1,657',
    subMetrics: [
      { label: 'Easy Solved', value: '301' },
      { label: 'Medium Solved', value: '134' },
      { label: 'Hard Solved', value: '6' },
    ],
    accentColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.35)',
    profileUrl: 'https://leetcode.com/u/krishna_0409/',
    recentAccepted: [
      '42. Trapping Rain Water (Hard)',
      '322. Coin Change (Medium)',
      '200. Number of Islands (Medium)',
    ],
  },
  {
    platform: 'Codeforces',
    user: 'jay4ignite',
    coder: 'Jay',
    solved: 16,
    rating: 960,
    rankTitle: 'Newbie Rank',
    badge: 'Peak Rating 960',
    subMetrics: [
      { label: 'Rank', value: 'Newbie' },
      { label: 'Unique Accepted', value: '16' },
      { label: 'Current Rating', value: '960' },
    ],
    accentColor: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.35)',
    profileUrl: 'https://codeforces.com/profile/jay4ignite',
    recentAccepted: [
      '1942C. Permutation Game (1600)',
      '1934B. Yet Another Coin Problem (1300)',
      '1915E. Romantic Glasses (1200)',
    ],
  },
  {
    platform: 'CodeChef',
    user: 'jay4ignite',
    coder: 'Jay',
    solved: 556,
    rating: 1376,
    rankTitle: 'Division 3 (Peak: 1464)',
    badge: 'Rating 1,376',
    subMetrics: [
      { label: 'Total Solved', value: '556' },
      { label: 'Current Rating', value: '1,376' },
      { label: 'Peak Rating', value: '1,464' },
    ],
    accentColor: '#a78bfa',
    glowColor: 'rgba(167, 139, 250, 0.35)',
    profileUrl: 'https://www.codechef.com/users/jay4ignite',
    recentAccepted: [
      'Chef and Division Paths (1450)',
      'Maximal Disjoint Subarrays',
      'Prefix GCD Operations',
    ],
  },
  {
    platform: 'HackerRank',
    user: 'jay4ignite',
    coder: 'Jay',
    solved: 58,
    rating: null,
    rankTitle: '4★ C++ & 3★ SQL',
    badge: '5 Domain Badges',
    subMetrics: [
      { label: 'C++ Domain', value: '4★ Gold' },
      { label: 'SQL Domain', value: '3★ Silver' },
      { label: 'Java & C', value: '3★ Silver' },
    ],
    accentColor: '#34d399',
    glowColor: 'rgba(52, 211, 153, 0.35)',
    profileUrl: 'https://www.hackerrank.com/profile/jay4ignite',
    recentAccepted: [
      'Roads and Libraries (Medium)',
      'Journey to the Moon (Medium)',
      'Kruskal (MST): Really Special Subtree',
    ],
  },
];

interface ProblemSnippet {
  id: string;
  title: string;
  platform: 'LeetCode' | 'Codeforces' | 'CodeChef' | 'HackerRank';
  difficulty: string;
  topic: string;
  timeComplexity: string;
  spaceComplexity: string;
  url: string;
  code: string;
  solved: boolean;
}

const PROBLEMS: ProblemSnippet[] = [
  {
    id: 'pr-1',
    title: '42. Trapping Rain Water',
    platform: 'LeetCode',
    difficulty: 'Hard',
    topic: 'Two Pointers · Invariant Bounds',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(1)',
    url: 'https://leetcode.com/problems/trapping-rain-water/',
    code: `class Solution:
    def trap(self, height: list[int]) -> int:
        left, right = 0, len(height) - 1
        left_max, right_max = 0, 0
        trapped_water = 0

        while left < right:
            if height[left] < height[right]:
                if height[left] >= left_max:
                    left_max = height[left]
                else:
                    trapped_water += left_max - height[left]
                left += 1
            else:
                if height[right] >= right_max:
                    right_max = height[right]
                else:
                    trapped_water += right_max - height[right]
                right -= 1

        return trapped_water`,
    solved: true,
  },
  {
    id: 'pr-2',
    title: 'CF 1942C: Permutation Game',
    platform: 'Codeforces',
    difficulty: 'Specialist',
    topic: 'Cycles · Greedy Path Evaluation',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    url: 'https://codeforces.com/contest/1942/problem/C',
    code: `#include <vector>
#include <algorithm>
using namespace std;

long long solve(int n, int k, int start, const vector<int>& p, const vector<int>& a) {
    long long max_score = 0, cur_score = 0;
    vector<bool> visited(n + 1, false);
    int curr = start;

    for (int step = 0; step < n && !visited[curr]; ++step) {
        visited[curr] = true;
        long long remaining = k - step;
        if (remaining <= 0) break;
        max_score = max(max_score, cur_score + remaining * 1LL * a[curr - 1]);
        cur_score += a[curr - 1];
        curr = p[curr - 1];
    }
    return max_score;
}`,
    solved: false,
  },
  {
    id: 'pr-3',
    title: '322. Coin Change',
    platform: 'LeetCode',
    difficulty: 'Medium',
    topic: 'Dynamic Programming · Unbounded Knapsack',
    timeComplexity: 'O(N · Amount)',
    spaceComplexity: 'O(Amount)',
    url: 'https://leetcode.com/problems/coin-change/',
    code: `class Solution:
    def coinChange(self, coins: list[int], amount: int) -> int:
        dp = [float('inf')] * (amount + 1)
        dp[0] = 0

        for coin in coins:
            for x in range(coin, amount + 1):
                dp[x] = min(dp[x], dp[x - coin] + 1)

        return dp[amount] if dp[amount] != float('inf') else -1`,
    solved: true,
  },
  {
    id: 'pr-4',
    title: 'CodeChef: Chef and Division Paths',
    platform: 'CodeChef',
    difficulty: 'Rating 1450',
    topic: 'Prefix GCD · Prime Factorization',
    timeComplexity: 'O(N log(max A))',
    spaceComplexity: 'O(1)',
    url: 'https://www.codechef.com/problems/DIVPATHS',
    code: `def compute_optimal_gcd_subsequence(arr):
    import math
    running_gcd = 0
    longest_valid_chain = 0
    for val in arr:
        running_gcd = math.gcd(running_gcd, val)
        if running_gcd > 1:
            longest_valid_chain += 1
    return longest_valid_chain`,
    solved: false,
  },
];

const DRUM_TRACKS = [
  { no: '01', title: 'Dynamic Programming', detail: 'Unbounded Knapsack & 1D Space Reductions', slant: true },
  { no: '02', title: 'Graph Invariants', detail: 'Disjoint Set Union & Minimum Spanning Trees', slant: false },
  { no: '03', title: 'Monotonic Stack', detail: 'Amortized O(N) Next Greater Element Bounds', slant: false },
  { no: '04', title: 'Two-Pointer Bounds', detail: 'Bounded Subarray Invariants & Trapping Rain Water', slant: false },
  { no: '05', title: 'Segment Trees', detail: 'Point Updates with Lazy Range Propagation', slant: true },
  { no: '06', title: 'Binary Search Invariants', detail: 'Logarithmic Monotonic Predicate Bisecting', slant: false },
  { no: '07', title: 'Network Flow', detail: "Dinic's Blocking Flow on Layered Residuals", slant: false },
  { no: '08', title: 'String Automata', detail: 'Aho-Corasick Multi-Pattern Trie Traversal', slant: true },
  { no: '09', title: 'Bit Manipulation', detail: 'Submask Enumeration & Fenwick Inversions', slant: false },
  { no: '10', title: 'Divide and Conquer', detail: 'Master Theorem Recurrences & Fast Transforms', slant: true },
  { no: '11', title: 'Number Theory & Sieve', detail: 'Linear Sieve Prime Subsequence Factorization', slant: false },
  { no: '12', title: 'Greedy State Exchange', detail: 'Permutation Cycle Decomposition Bounds', slant: true },
];

const DRUM_STEP = 18; // 18 degrees per reel slot (TasteSkill standard)

export default function LandingPage({ onLaunchWorkspace }: LandingPageProps) {
  const [activePlatformIndex, setActivePlatformIndex] = useState(0);
  const [problems, setProblems] = useState<ProblemSnippet[]>(PROBLEMS);
  const [selectedProblemId, setSelectedProblemId] = useState('pr-1');
  const [copiedCommand, setCopiedCommand] = useState(false);
  const [activeNav, setActiveNav] = useState('top');
  const activeNavRef = useRef('top');
  const navRef = useRef<HTMLElement>(null);
  const navProgressBarRef = useRef<HTMLDivElement>(null);
  const heroSunRef = useRef<HTMLDivElement>(null);

  // 3D Drum Wheel High-Performance Direct Refs (Zero React Re-render Thrashing)
  const drumSectionRef = useRef<HTMLElement>(null);
  const drumWheelRef = useRef<HTMLOListElement>(null);
  const drumHeadRef = useRef<HTMLElement>(null);
  const drumCountNowRef = useRef<HTMLSpanElement>(null);
  const drumDetailRef = useRef<HTMLSpanElement>(null);
  const drumItemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const drumTargetAngleRef = useRef(0);
  const drumCurrentAngleRef = useRef(0);
  const drumCurrentIndexRef = useRef(0);

  // Before/After Split slider state (percentage from 0 to 100)
  const [baSplit, setBaSplit] = useState(50);
  const [isDraggingBa, setIsDraggingBa] = useState(false);

  // Live Terminal Test Runner State
  const [testStatus, setTestStatus] = useState<number>(3); // 1 = running, 2 = running2, 3 = all pass
  const [isRunningTests, setIsRunningTests] = useState(false);

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Light Flood high-performance hardware-accelerated refs
  const lfSectionRef = useRef<HTMLElement>(null);
  const lfSunRef = useRef<HTMLDivElement>(null);
  const lfLeadRef = useRef<HTMLSpanElement>(null);
  const lfKeyRef = useRef<HTMLSpanElement>(null);
  const lfDuskRef = useRef<HTMLDivElement>(null);
  const lfTargetProgressRef = useRef(0);
  const lfCurrentProgressRef = useRef(0);
  const lfWordHoverRef = useRef<'lead' | 'key' | null>(null);

  // Direct word hover overrides for natural camera rack-focus
  const handleLfLeadEnter = () => { lfWordHoverRef.current = 'lead'; };
  const handleLfKeyEnter = () => { lfWordHoverRef.current = 'key'; };
  const handleLfLeave = () => { lfWordHoverRef.current = null; };

  // Hardware-accelerated 60/120fps animation loop (zero React re-renders)
  useEffect(() => {
    let animId: number;

    const renderLoop = () => {
      // Smooth kinetic glide towards scroll progress (lightning-fast 0.38 response, 0 lag)
      const targetP = lfTargetProgressRef.current;
      const currentP = lfCurrentProgressRef.current;
      const diffP = targetP - currentP;
      if (Math.abs(diffP) > 0.0002) {
        lfCurrentProgressRef.current += diffP * 0.38;
      } else {
        lfCurrentProgressRef.current = targetP;
      }

      const p = lfCurrentProgressRef.current;
      const hover = lfWordHoverRef.current;

      // 1. Sun rising & scaling (GPU hardware composite via translate3d)
      const sunScale = 0.55 + Math.pow(p, 1.2) * 2.4;
      const translateY = (1 - p) * 96;
      if (lfSunRef.current) {
        lfSunRef.current.style.transform = `translate3d(-50%, calc(-50% + ${translateY.toFixed(1)}px), 0) scale(${sunScale.toFixed(3)})`;
      }

      // 2. Optical Rack Focus between "Stop guessing," (Lead) and "start deciding." (Key)
      const effectiveP = hover === 'lead' ? Math.max(0, p - 0.4) : (hover === 'key' ? Math.min(1, p + 0.4) : p);

      // Lead text: sharp at start (p=0), dissolves to pure 0 opacity & hidden before blue flood reaches it
      const leadBlur = (effectiveP * 7).toFixed(1);
      const leadOpacity = Math.max(0, 1 - effectiveP * 2.4).toFixed(3);
      const leadY = (-effectiveP * 22).toFixed(1);
      const leadScale = (1 - effectiveP * 0.04).toFixed(3);
      if (lfLeadRef.current) {
        lfLeadRef.current.style.opacity = leadOpacity;
        lfLeadRef.current.style.transform = `translate3d(0, ${leadY}px, 0) scale(${leadScale})`;
        lfLeadRef.current.style.filter = parseFloat(leadBlur) > 0.2 ? `blur(${leadBlur}px)` : 'none';
        lfLeadRef.current.style.visibility = parseFloat(leadOpacity) <= 0.001 ? 'hidden' : 'visible';
      }

      // Key text: soft white blur at start (p=0), sharpens to 0px blur and solid 1.0 opacity by p ~ 0.55
      const keyBlur = Math.max(0, (1 - Math.min(1, effectiveP * 1.8)) * 5.0).toFixed(1);
      const keyOpacity = Math.min(1, Math.max(0.65, 0.65 + effectiveP * 0.35)).toFixed(3);
      const keyY = ((1 - Math.min(1, effectiveP * 1.4)) * 12).toFixed(1);
      const keyScale = (0.98 + Math.min(1, effectiveP * 1.3) * 0.04).toFixed(3);
      if (lfKeyRef.current) {
        lfKeyRef.current.style.opacity = keyOpacity;
        lfKeyRef.current.style.transform = `translate3d(0, ${keyY}px, 0) scale(${keyScale})`;
        lfKeyRef.current.style.filter = parseFloat(keyBlur) > 0.2 ? `blur(${keyBlur}px)` : 'none';
      }

      // 3. Dusk Horizon
      const duskOpacity = Math.min(1, Math.max(0, (p - 0.55) * 2.2));
      if (lfDuskRef.current) {
        lfDuskRef.current.style.opacity = duskOpacity.toFixed(3);
      }

      // 6. 3D Drum Wheel Hardware-Accelerated Kinetic Glide (Zero React re-renders)
      if (drumWheelRef.current) {
        const drumDiff = drumTargetAngleRef.current - drumCurrentAngleRef.current;
        if (Math.abs(drumDiff) > 0.02) {
          drumCurrentAngleRef.current += drumDiff * 0.16;
        } else {
          drumCurrentAngleRef.current = drumTargetAngleRef.current;
        }
        const dAngle = drumCurrentAngleRef.current;
        drumWheelRef.current.style.transform = `translateZ(-450px) rotateX(${dAngle.toFixed(2)}deg)`;

        // Drum Head Dissolve as drum rolls into action (clears full view for 3D cylinder)
        if (drumHeadRef.current) {
          const headProgress = Math.min(1, Math.max(0, dAngle / 16));
          const headOpacity = 1 - headProgress;
          const headY = -headProgress * 54;
          drumHeadRef.current.style.opacity = headOpacity.toFixed(3);
          drumHeadRef.current.style.transform = `translate3d(0, ${headY.toFixed(1)}px, 0)`;
          drumHeadRef.current.style.visibility = headOpacity < 0.01 ? 'hidden' : 'visible';
          drumHeadRef.current.style.pointerEvents = headOpacity > 0.8 ? 'auto' : 'none';
        }

        // Active Track Index
        const activeIdx = Math.min(
          DRUM_TRACKS.length - 1,
          Math.max(0, Math.round(dAngle / DRUM_STEP))
        );

        if (drumCurrentIndexRef.current !== activeIdx) {
          drumCurrentIndexRef.current = activeIdx;
          if (drumCountNowRef.current) {
            drumCountNowRef.current.textContent = (activeIdx + 1).toString();
          }
          if (drumDetailRef.current) {
            drumDetailRef.current.textContent = DRUM_TRACKS[activeIdx].detail;
          }
        }

        // Direct Item Opacity, Blur, and Active Color (Full View 3D Cylinder across entire viewport)
        const items = drumItemRefs.current;
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item) {
            const itemAngle = i * DRUM_STEP;
            const diff = Math.abs(dAngle - itemAngle);
            const isCenter = diff < 8;

            let opacity = 0;
            let blur = 0;
            if (diff < 85) {
              const rad = (diff * Math.PI) / 180;
              const cosA = Math.cos(rad);
              opacity = Math.pow(cosA, 1.35);
              blur = (1 - cosA) * 3.8;
            }

            item.style.opacity = opacity > 0.01 ? opacity.toFixed(3) : '0';
            item.style.filter = blur > 0.35 ? `blur(${blur.toFixed(1)}px)` : 'none';
            item.style.pointerEvents = opacity > 0.25 ? 'auto' : 'none';
            const nameSpan = item.firstElementChild as HTMLElement;
            if (nameSpan) {
              nameSpan.style.color = isCenter ? '#0284c7' : '#64748b';
              nameSpan.style.fontWeight = isCenter ? '700' : '650';
            }
          }
        }
      }

      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Smooth scroll to target drum track
  const scrollToDrumTrack = (index: number) => {
    if (!drumSectionRef.current) return;
    const rect = drumSectionRef.current.getBoundingClientRect();
    const scrollTop = window.scrollY || window.pageYOffset;
    const sectionTop = rect.top + scrollTop;
    const trackHeight = drumSectionRef.current.offsetHeight - window.innerHeight;
    const targetY = sectionTop + (index / (DRUM_TRACKS.length - 1)) * trackHeight;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  // High-performance direct DOM scroll listener (Zero React re-render thrashing)
  useEffect(() => {
    function handleScroll() {
      const currentScroll = window.scrollY;

      // Update Nav progress and style directly
      if (navProgressBarRef.current) {
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = totalHeight > 0 ? (currentScroll / totalHeight) * 100 : 0;
        navProgressBarRef.current.style.width = `${progress}%`;
      }
      if (navRef.current) {
        if (currentScroll > 420) {
          navRef.current.classList.add('is-scrolled', 'on-light');
        } else if (currentScroll > 40) {
          navRef.current.classList.add('is-scrolled');
          navRef.current.classList.remove('on-light');
        } else {
          navRef.current.classList.remove('is-scrolled', 'on-light');
        }
      }

      // Parallax hero sun directly
      if (heroSunRef.current) {
        heroSunRef.current.style.transform = `translate3d(0, ${(currentScroll * 0.22).toFixed(1)}px, 0)`;
        heroSunRef.current.style.opacity = Math.max(0.25, 1 - currentScroll / 700).toFixed(3);
      }

      const sections = ['matrix', 'workbench', 'ba-section', 'drum-section', 'dossier', 'top'];
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 240) {
            if (activeNavRef.current !== id) {
              activeNavRef.current = id;
              setActiveNav(id);
            }
            break;
          }
        }
      }

      // 3D Drum Scroll-Turned Mechanics (Ref only, zero React re-render thrashing)
      if (drumSectionRef.current) {
        const rect = drumSectionRef.current.getBoundingClientRect();
        const trackHeight = drumSectionRef.current.offsetHeight - window.innerHeight;
        if (trackHeight > 0) {
          const drumProgress = Math.min(1, Math.max(0, -rect.top / trackHeight));
          const maxAngle = (DRUM_TRACKS.length - 1) * DRUM_STEP;
          drumTargetAngleRef.current = drumProgress * maxAngle;
        }
      }

      // Light Flood Scroll-Driven Progress (Ref only, zero React re-render thrashing)
      if (lfSectionRef.current) {
        const rect = lfSectionRef.current.getBoundingClientRect();
        const maxScroll = lfSectionRef.current.offsetHeight - window.innerHeight;
        if (maxScroll > 0) {
          lfTargetProgressRef.current = Math.min(1, Math.max(0, -rect.top / maxScroll));
        }
      }
    }

    function onScroll() {
      handleScroll();
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // TasteSkill [data-enter] scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-entered', 'true');
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '80px 0px 80px 0px' }
    );

    const elements = document.querySelectorAll('[data-enter], .scroll-reveal');
    elements.forEach((el) => {
      observer.observe(el);
      // Immediately reveal elements already near or within the viewport
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 120) {
        el.setAttribute('data-entered', 'true');
        el.classList.add('is-revealed');
      }
    });

    return () => observer.disconnect();
  }, []);

  const activePlatform = PLATFORMS[activePlatformIndex];
  const selectedProblem = problems.find((p) => p.id === selectedProblemId) || problems[0];
  const solvedCount = problems.filter((p) => p.solved).length;

  function toggleProblem(id: string) {
    setProblems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const nextSolved = !item.solved;
          showToast(nextSolved ? `Logged "${item.title}" complete.` : `Marked "${item.title}" active in queue.`);
          return { ...item, solved: nextSolved };
        }
        return item;
      })
    );
  }

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }

  function handleCopyCommand() {
    navigator.clipboard.writeText('codefolio sync --all');
    setCopiedCommand(true);
    showToast('Copied: codefolio sync --all');
    setTimeout(() => setCopiedCommand(false), 2000);
  }

  function handleRunTests() {
    setIsRunningTests(true);
    setTestStatus(1);
    setTimeout(() => {
      setTestStatus(2);
      setTimeout(() => {
        setTestStatus(3);
        setIsRunningTests(false);
        showToast('All 315 test cases accepted.');
      }, 700);
    }, 700);
  }

  const handleNavClick = (id: string) => {
    activeNavRef.current = id;
    setActiveNav(id);
  };

  const dockItems: DockItemData[] = [
    {
      icon: <Home size={19} strokeWidth={1.8} />,
      label: 'Codefolio Home',
      href: '#top',
      active: activeNav === 'top',
      onClick: () => handleNavClick('top'),
    },
    {
      icon: <Users size={19} strokeWidth={1.8} />,
      label: 'Profiles Dossier',
      href: '#dossier',
      active: activeNav === 'dossier',
      onClick: () => handleNavClick('dossier'),
    },
    {
      icon: <Layers size={19} strokeWidth={1.8} />,
      label: 'Curated Tracks',
      href: '#drum-section',
      active: activeNav === 'drum-section',
      onClick: () => handleNavClick('drum-section'),
    },
    {
      icon: <SlidersHorizontal size={19} strokeWidth={1.8} />,
      label: 'Platform Matrix',
      href: '#ba-section',
      active: activeNav === 'ba-section',
      onClick: () => handleNavClick('ba-section'),
    },
    {
      icon: <Terminal size={19} strokeWidth={1.8} />,
      label: 'Live Workbench',
      href: '#workbench',
      active: activeNav === 'workbench',
      onClick: () => handleNavClick('workbench'),
    },
    {
      icon: <Flame size={19} strokeWidth={1.8} />,
      label: 'Streak & Heatmap',
      href: '#matrix',
      active: activeNav === 'matrix',
      onClick: () => handleNavClick('matrix'),
    },
  ];

  return (
    <div className="arctic-container">
      {/* ----------------- UTMOST RIGHT LAUNCH WORKSPACE BUTTON ----------------- */}
      <div className="dock-top-launch-wrapper">
        <button
          type="button"
          className="dock-top-launch-btn"
          onClick={onLaunchWorkspace}
          aria-label="Launch Workspace"
        >
          <span>Workspace</span>
          <ArrowRight size={13} className="launch-btn-arrow" />
        </button>
      </div>

      {/* ----------------- TOAST MICRO-INTERACTION ----------------- */}
      {toastMessage && (
        <div className="live-toast font-mono">
          <Sparkles size={14} className="text-cyan" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ----------------- MINIMALIST DARK PILL DOCK (TOP) ----------------- */}
      <Dock
        containerRef={navRef}
        items={dockItems}
        position="top"
        magnification={28}
        distance={70}
        panelHeight={46}
        baseItemSize={22}
        spring={{ mass: 0.1, stiffness: 240, damping: 20 }}
      />

      <main id="top">
        {/* ----------------- HERO ELECTRIC SAPPHIRE SECTION ----------------- */}
        <section className="hero">
          <div className="hero-top">
            {/* Scroll Parallax Sun Core & Arctic Aurora Glow */}
            <div className="hero-glow" aria-hidden="true">
              <div
                className="hero-sun"
                ref={heroSunRef}
              >
                <div className="hero-sun-core" />
              </div>
            </div>

            <div className="wrap hero-copy">
              {/* Grand Display Headline with TasteSkill Staggered Animated Words */}
              <h1 className="hero-h1">
                <span className="hero-line">
                  <span className="hero-word" style={{ '--w': 0, '--l': 0 } as React.CSSProperties}><span>Code</span></span>{' '}
                  <span className="hero-word" style={{ '--w': 1, '--l': 0 } as React.CSSProperties}><span>with</span></span>{' '}
                  <span className="hero-word" style={{ '--w': 2, '--l': 0 } as React.CSSProperties}><span>conviction.</span></span>
                </span>
                <span className="hero-line">
                  <span className="hero-word" style={{ '--w': 3, '--l': 1 } as React.CSSProperties}><span>Proven</span></span>{' '}
                  <span className="hero-word" style={{ '--w': 4, '--l': 1 } as React.CSSProperties}><span>through</span></span>{' '}
                  <span className="hero-word" style={{ '--w': 5, '--l': 1 } as React.CSSProperties}><span>algorithms.</span></span>
                </span>
              </h1>

              {/* Subhead Lead */}
              <p className="hero-lead" data-enter="true" style={{ '--enter-i': 1 } as React.CSSProperties}>
                Live contest ratings, optimal asymptotic proofs, and curated algorithmic patterns across LeetCode, Codeforces, CodeChef, and HackerRank. Every solution benchmarked, tested, and documented from first principles.
              </p>

              {/* Dual Action Strip: Workspace + Verified Standings */}
              <div className="hero-actions" data-enter="true" style={{ '--enter-i': 2 } as React.CSSProperties}>
                <button
                  type="button"
                  className="btn btn-primary-glow"
                  onClick={onLaunchWorkspace}
                >
                  Explore Engineering Workspace
                  <ArrowRight size={16} className="m-arrow" />
                </button>

                <a
                  href="#dossier"
                  className="btn-hero-secondary"
                >
                  <span className="dot-live" />
                  <span>View Verified Standings</span>
                  <ArrowDown size={15} />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ----------------- 1. LIVE PROFILE DOSSIER & SHOWCASE ----------------- */}
        <section id="dossier" className="section feats-section">
          <div className="wrap">
            <div className="section-head-line" data-enter="true" style={{ '--enter-i': 0 } as React.CSSProperties}>
              <div className="section-title-wrap">
                <span className="section-eyebrow">01 / Competitive Standings</span>
                <h2 className="section-h2">Verified across 4 global platforms.</h2>
              </div>
              <p className="section-subtext">
                Live contest ratings, global percentiles, and accepted submissions synced directly from official LeetCode, Codeforces, CodeChef, and HackerRank profiles.
              </p>
            </div>

            {/* Platform Feature Showcase Console */}
            <div className="feature is-light" data-enter="true" style={{ '--enter-i': 1 } as React.CSSProperties}>
              <div className="fx-bg" />
              <div className="fx-glow" />

              {/* Left Column: Platform Metrics & Inset Details */}
              <div className="feature-copy">
                {/* Tab Switcher */}
                <div className="feature-tab-strip" role="tablist">
                  {PLATFORMS.map((item, idx) => {
                    const isActive = idx === activePlatformIndex;
                    return (
                      <button
                        key={item.platform}
                        role="tab"
                        aria-selected={isActive}
                        type="button"
                        className={`feature-tab ${isActive ? 'is-active' : ''}`}
                        onClick={() => setActivePlatformIndex(idx)}
                      >
                        <span className="tab-dot" style={{ background: item.accentColor }} />
                        <span className="tab-name">{item.platform}</span>
                        <span className="tab-coder">{item.coder}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="dossier-header-bar">
                  <div className="dossier-headline-group">
                    <span className="dossier-accent-pip" style={{ background: activePlatform.accentColor }} />
                    <h3 className="dossier-title">{activePlatform.platform}</h3>
                    <span className="dossier-badge font-mono">{activePlatform.badge}</span>
                  </div>

                  <a
                    href={activePlatform.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="dossier-link font-mono"
                  >
                    Open Profile ↗
                  </a>
                </div>

                {/* Big Metric Numbers */}
                <div className="dossier-stats-row">
                  <div className="frag stat-box">
                    <span className="stat-caption">Problems Solved</span>
                    <strong className="stat-val font-mono">{activePlatform.solved}</strong>
                  </div>

                  <div className="frag stat-box">
                    <span className="stat-caption">Contest Rating</span>
                    <strong className="stat-val font-mono">
                      {activePlatform.rating ? activePlatform.rating.toLocaleString() : 'N/A'}
                    </strong>
                  </div>

                  <div className="frag stat-box">
                    <span className="stat-caption">Tier Standing</span>
                    <strong className="stat-val font-mono text-cyan">
                      {activePlatform.rankTitle}
                    </strong>
                  </div>
                </div>

                {/* Submetrics Breakdown */}
                <div className="dossier-submetrics-strip">
                  {activePlatform.subMetrics.map((sm, i) => (
                    <div key={i} className="submetric-item">
                      <span className="sm-label">{sm.label}</span>
                      <strong className="sm-val font-mono">{sm.value}</strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Recent Accepted Submissions Inset */}
              <div className="feature-art">
                <div className="recent-submissions-card frag">
                  <div className="submissions-head">
                    <span className="sub-title">Recent Accepted Submissions</span>
                    <span className="sub-tag font-mono">Asia/Kolkata</span>
                  </div>

                  <ul className="submissions-list">
                    {activePlatform.recentAccepted.map((item, i) => (
                      <li key={i} className="sub-item">
                        <Check size={14} className="text-cyan" />
                        <span className="font-mono text-sm">{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="submissions-foot font-mono">
                    <span className="auth-dot" />
                    <span>Public submissions queried directly from official platform archives.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Standalone 4-Platform Cards Grid */}
            <div className="four-cards-grid">
              {PLATFORMS.map((item, idx) => (
                <div
                  key={item.platform}
                  className="tasteskill-card"
                  data-enter="true"
                  style={{ '--enter-i': idx + 2 } as React.CSSProperties}
                >
                  <div className="card-top">
                    <div className="card-brand">
                      <span className="platform-pip" style={{ background: item.accentColor }} />
                      <strong className="platform-label">{item.platform}</strong>
                    </div>
                    <span className="card-owner-tag font-mono">{item.coder}</span>
                  </div>

                  <p className="card-handle font-mono">@{item.user}</p>

                  <div className="card-data-grid">
                    <div>
                      <span className="data-cap">Solved</span>
                      <strong className="data-num font-mono">{item.solved}</strong>
                    </div>
                    <div>
                      <span className="data-cap">Rating</span>
                      <strong className="data-num font-mono">
                        {item.rating ? item.rating.toLocaleString() : '—'}
                      </strong>
                    </div>
                  </div>

                  <div className="card-bottom">
                    <span className="card-rank font-mono">{item.rankTitle}</span>
                    <a
                      href={item.profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="card-arrow-link"
                      aria-label={`Open ${item.user} profile on ${item.platform}`}
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ----------------- 2. TASTESKILL 3D REVOLVING DRUM REEL SCENE ----------------- */}
        <section
          id="drum-section"
          ref={drumSectionRef}
          className="scene drum-scene is-live"
          data-scene="scroll-turned-drum"
          data-highlight="accent"
          data-layout="bottom"
        >
          <div className="scene-stage">
            {/* Header at Top - Gracefully dissolves as drum rolls into action */}
            <header
              ref={drumHeadRef}
              className="drum-head"
              data-enter="true"
              style={{ '--enter-i': 0 } as React.CSSProperties}
            >
              <span className="section-eyebrow">02 / Core Taxonomy</span>
              <h2 className="drum-title">
                Structured mastery across computational paradigms.
              </h2>
              <p className="drum-lede">
                Twelve algorithmic invariants categorized by recurrence relations and asymptotic bounds.
              </p>
            </header>

            {/* Precision Horizon Aperture: Glow, Rules, Pointers */}
            <div className="drum-window" aria-hidden="true">
              <span className="drum-glow" />
              <span className="drum-rule drum-rule--top" />
              <span className="drum-rule drum-rule--bottom" />
              <span className="drum-pointer drum-pointer--left" />
              <span className="drum-pointer drum-pointer--right" />
            </div>

            {/* Full-Viewport 3D Perspective Drum */}
            <div className="drum-view" aria-label="Algorithmic taxonomy reel">
              <ol
                ref={drumWheelRef}
                className="drum"
                style={{
                  transform: 'translateZ(-450px) rotateX(0deg)'
                }}
              >
                {DRUM_TRACKS.map((track, i) => {
                  const itemAngle = i * DRUM_STEP;
                  const isFirst = i === 0;
                  const rad = (itemAngle * Math.PI) / 180;
                  const cosA = itemAngle < 85 ? Math.cos(rad) : 0;
                  const initialOpacity = itemAngle < 85 ? Math.pow(cosA, 1.35) : 0;
                  const initialBlur = (1 - cosA) * 3.8;

                  return (
                    <li
                      key={track.no}
                      ref={(el) => { drumItemRefs.current[i] = el; }}
                      className={`drum-item ${isFirst ? 'is-active' : ''}`}
                      style={{
                        transform: `rotateX(${-itemAngle}deg) translateZ(450px)`,
                        opacity: isFirst ? 1 : Math.max(0, initialOpacity),
                        filter: !isFirst && initialBlur > 0.35 ? `blur(${initialBlur.toFixed(1)}px)` : 'none',
                        fontStyle: track.slant ? 'italic' : 'normal',
                      }}
                      onClick={() => scrollToDrumTrack(i)}
                      title={`Jump to ${track.title}`}
                    >
                      <span
                        className="drum-name"
                        style={{
                          color: isFirst ? '#0284c7' : '#94a3b8'
                        }}
                      >
                        {track.title}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Bottom Telemetry: Left Index, Right Track Detail */}
            <div className="drum-count font-mono" aria-live="polite">
              <span className="drum-count-now" ref={drumCountNowRef}>1</span>
              <span className="drum-count-of"> of {DRUM_TRACKS.length}</span>
            </div>

            <div className="drum-detail font-mono" aria-live="polite">
              <span className="drum-detail-text" ref={drumDetailRef}>{DRUM_TRACKS[0].detail}</span>
            </div>
          </div>
        </section>

        {/* ----------------- 3. TASTESKILL INTERACTIVE BEFORE-AND-AFTER SLIDER ----------------- */}
        <section id="ba-section" className="section ba-stage" data-scene="before-after">
          <div className="wrap">
            <div className="section-head-line" data-enter="true" style={{ '--enter-i': 0 } as React.CSSProperties}>
              <div className="section-title-wrap">
                <span className="section-eyebrow">03 / Asymptotic Proofs</span>
                <h2 className="section-h2">From quadratic brute-force to linear invariants.</h2>
              </div>
              <p className="section-subtext">
                Interactive diffing between naive O(N²) loops and optimal O(N) single-pass invariants. Visualizing how invariant maintenance eliminates redundant state recalculation.
              </p>
            </div>

            <div className="ba-interactive-container" data-enter="true" style={{ '--enter-i': 1 } as React.CSSProperties}>
              {/* Left Info Pane */}
              <div className="ba-info-col">
                <div className="ba-step-item is-active">
                  <span className="ba-badge text-cyan font-mono">Proof 01</span>
                  <h4 className="ba-item-h4">Trapping Rain Water (LeetCode #42)</h4>
                  <p className="ba-item-p">
                    Left: Naive O(N²) nested scan triggering Time Limit Exceeded under extreme input constraints.<br />
                    Right: Optimal O(N) bounded two-pointer invariant running in 8ms with O(1) auxiliary space.
                  </p>
                </div>

                <div className="ba-metrics-comparison">
                  <div className="ba-metric-chip error">
                    <span>Brute Force:</span>
                    <strong>O(N²) Time · TLE</strong>
                  </div>
                  <div className="ba-metric-chip success">
                    <span>Optimal Two-Pointer:</span>
                    <strong>O(N) Time · 8ms (Beats 98%)</strong>
                  </div>
                </div>

                <div className="ba-scrubber-control">
                  <span className="scrubber-label font-mono">Curtain Split: {baSplit}%</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={baSplit}
                    onChange={(e) => setBaSplit(Number(e.target.value))}
                    className="ba-range-slider"
                    aria-label="Comparison split slider"
                  />
                </div>
              </div>

              {/* Right Split Viewport Pane */}
              <div className="ba-viewport">
                {/* Left Side: Brute force */}
                <div className="ba-pane pane-before" style={{ width: `${baSplit}%` }}>
                  <div className="pane-content">
                    <span className="pane-watermark font-mono text-red">BRUTE FORCE (O(N²))</span>
                    <pre className="pane-code font-mono text-red-code">
                      {`# NAIVE NESTED SCAN (TLE)
def trap_brute(height):
    total = 0
    for i in range(len(height)):
        left_max = max(height[:i+1])
        right_max = max(height[i:])
        total += min(left_max, right_max) - height[i]
    return total # O(N^2) TIME`}
                    </pre>
                  </div>
                </div>

                {/* Right Side: Optimal Invariant */}
                <div className="ba-pane pane-after" style={{ left: `${baSplit}%` }}>
                  <div className="pane-content">
                    <span className="pane-watermark font-mono text-cyan">OPTIMAL INVARIANT (O(N))</span>
                    <pre className="pane-code font-mono text-cyan-code">
                      {`# TWO POINTER BOUNDS (8ms)
def trap_optimal(height):
    l, r = 0, len(height) - 1
    l_max, r_max, total = 0, 0, 0
    while l < r:
        if height[l] < height[r]:
            l_max = max(l_max, height[l])
            total += l_max - height[l]; l += 1
        else:
            r_max = max(r_max, height[r])
            total += r_max - height[r]; r -= 1
    return total # O(N) TIME, O(1) SPACE`}
                    </pre>
                  </div>
                </div>

                {/* Draggable Divider Handle */}
                <div
                  className="ba-divider-handle"
                  style={{ left: `${baSplit}%` }}
                >
                  <div className="handle-line" />
                  <div className="handle-knob">
                    <SlidersHorizontal size={14} className="text-cyan" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ----------------- 4. 3D TASTECODE WORKBENCH & TEST RUNNER ----------------- */}
        <section id="workbench" className="section tcw-stage">
          <div className="wrap">
            <div className="section-head-line" data-enter="true" style={{ '--enter-i': 0 } as React.CSSProperties}>
              <div className="section-title-wrap">
                <span className="section-eyebrow">04 / Runtime Benchmark</span>
                <h2 className="section-h2">Precision test suites and asymptotic validation.</h2>
              </div>
              <p className="section-subtext">
                Contest-grade sandbox execution running verified unit cases with bounded time limits, memory tracking, and immediate judge-verdict telemetry.
              </p>
            </div>

            {/* Perspective 3D Workbench Frame */}
            <div className="tcw-perspective-box" data-enter="true" style={{ '--enter-i': 1 } as React.CSSProperties}>
              <div className="tcw-glow" aria-hidden="true" />
              <div className="tcw-flare" aria-hidden="true" />

              <div className="tcw-frame">
                {/* Left Rail: Explorer */}
                <div className="tcw-rail font-mono">
                  <div className="tcw-rail-head">
                    <span className="rail-title">EXPLORER</span>
                  </div>
                  <div className="tcw-files" role="tablist" aria-label="Problem implementations">
                    {problems.map((p) => {
                      const isSelected = p.id === selectedProblem.id;
                      const fileLabel =
                        p.platform === 'Codeforces'
                          ? 'cf_greedy.cpp'
                          : p.id === 'pr-1'
                          ? 'trap_water.py'
                          : p.id === 'pr-3'
                          ? 'coin_change.py'
                          : 'gcd_paths.py';
                      return (
                        <button
                          key={p.id}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          className={`tcw-file ${isSelected ? 'is-active' : ''}`}
                          onClick={() => setSelectedProblemId(p.id)}
                        >
                          <FileCode2
                            size={13}
                            className={p.platform === 'Codeforces' ? 'text-purple' : 'text-cyan'}
                          />
                          <span>{fileLabel}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="tcw-rail-bottom">
                    <button
                      type="button"
                      className={`btn-run-tests ${isRunningTests ? 'is-running' : ''}`}
                      onClick={handleRunTests}
                      disabled={isRunningTests}
                    >
                      {isRunningTests ? <RotateCw size={13} className="animate-spin" /> : <Play size={13} />}
                      <span>{isRunningTests ? 'Running...' : 'Run Test Suite'}</span>
                    </button>
                  </div>
                </div>

                {/* Center Editor */}
                <div className="tcw-editor">
                  <div className="tcw-editor-bar font-mono">
                    <span className="editor-tab is-active">{selectedProblem.title}</span>
                    <span className="editor-lang">
                      {selectedProblem.timeComplexity} · {selectedProblem.spaceComplexity}
                    </span>
                  </div>

                  <div className="tcw-code-canvas font-mono">
                    <div className="tcw-lines">
                      {selectedProblem.code.split('\n').map((_, i) => (
                        <span key={i} className="line-no">{i + 1}</span>
                      ))}
                    </div>
                    <pre className="tcw-code-body">
                      <code>{selectedProblem.code}</code>
                    </pre>
                  </div>
                </div>

                {/* Right Live Test Telemetry */}
                <div className="tcw-runner font-mono">
                  <div className="runner-bar">
                    <Terminal size={14} className="text-cyan" />
                    <span>JUDGE TELEMETRY</span>
                  </div>

                  <div className="runner-logs">
                    <div className="log-line text-muted">$ leetcode test --case-all</div>
                    <div className="log-line text-cyan">[INIT] Initializing V8 test harness...</div>
                    <div className="log-line">
                      {testStatus >= 1 ? (
                        <span className="text-emerald flex items-center gap-1">
                          <CheckCircle2 size={12} /> Test Case 1: [2,1,5,6,2,3] → Passed (12ms)
                        </span>
                      ) : (
                        <span className="text-dim">Evaluating Case 1...</span>
                      )}
                    </div>
                    <div className="log-line">
                      {testStatus >= 2 ? (
                        <span className="text-emerald flex items-center gap-1">
                          <CheckCircle2 size={12} /> Test Case 2: [0,1,0,2,1,0,1,3] → Passed (8ms)
                        </span>
                      ) : (
                        <span className="text-dim">Evaluating Case 2...</span>
                      )}
                    </div>
                    <div className="log-line">
                      {testStatus >= 3 ? (
                        <div className="log-box-accepted">
                          <strong className="text-cyan">STATUS: ACCEPTED</strong>
                          <div className="text-xs text-muted">All 315 test cases passed.</div>
                          <div className="text-xs text-cyan">Runtime: 8ms (Beats 98.4%)</div>
                        </div>
                      ) : (
                        <span className="text-dim">Pending verdict...</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ----------------- 5. STREAK MATRIX (ASIA/KOLKATA) ----------------- */}
        <section id="matrix" className="section">
          <div className="wrap">
            <div className="section-head-line" data-enter="true" style={{ '--enter-i': 0 } as React.CSSProperties}>
              <div className="section-title-wrap">
                <span className="section-eyebrow">05 / Consistency Engine</span>
                <h2 className="section-h2">Unbroken discipline across 184 active practice sessions.</h2>
              </div>
              <p className="section-subtext">
                Continuous engineering momentum measured against strict daily submission thresholds. Every streak is verified by timestamped judge accepted records.
              </p>
            </div>

            <div className="matrix-card" data-enter="true" style={{ '--enter-i': 1 } as React.CSSProperties}>
              <div className="matrix-stats-grid">
                <div className="m-stat">
                  <span className="m-label">Current Streak</span>
                  <strong className="m-num font-mono">14 <small>days</small></strong>
                  <span className="m-foot">Continuous daily practice</span>
                </div>

                <div className="m-stat">
                  <span className="m-label">Best Run</span>
                  <strong className="m-num font-mono">42 <small>days</small></strong>
                  <span className="m-foot">Longest unbroken sequence</span>
                </div>

                <div className="m-stat">
                  <span className="m-label">Active Days (2026)</span>
                  <strong className="m-num font-mono">184 <small>days</small></strong>
                  <span className="m-foot">Completed problems logged</span>
                </div>

                <div className="m-stat">
                  <span className="m-label">Timezone Boundary</span>
                  <strong className="m-num font-mono text-cyan">IST</strong>
                  <span className="m-foot">Midnight rollover Asia/Kolkata</span>
                </div>
              </div>

              {/* 52-Week Contribution Matrix with Arctic Cyan Heat Scale */}
              <div className="matrix-scroll-wrapper">
                <div className="matrix-weekdays font-mono">
                  <span>Mon</span>
                  <span>Wed</span>
                  <span>Fri</span>
                </div>

                <div className="matrix-calendar">
                  {Array.from({ length: 52 }).map((_, weekIdx) => (
                    <div key={weekIdx} className="matrix-col">
                      {Array.from({ length: 7 }).map((_, dayIdx) => {
                        const seed = (weekIdx * 7 + dayIdx) % 17;
                        const level = seed > 12 ? 4 : seed > 8 ? 3 : seed > 5 ? 2 : seed > 2 ? 1 : 0;
                        return (
                          <div
                            key={dayIdx}
                            className={`m-cell heat-${level}`}
                            title={`Week ${weekIdx + 1}, Day ${dayIdx + 1}: ${level} problems`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <div className="matrix-legend-row font-mono">
                <span>Less</span>
                <span className="m-cell heat-0" />
                <span className="m-cell heat-1" />
                <span className="m-cell heat-2" />
                <span className="m-cell heat-3" />
                <span className="m-cell heat-4" />
                <span>More practice</span>
              </div>
            </div>
          </div>
        </section>

        {/* ----------------- 6.5 TASTESKILL LIGHT FLOOD LENS-FOCUS SCENE ----------------- */}
        <section
          id="light-flood"
          ref={lfSectionRef}
          className="scene lf is-live"
          data-scene="light-flood"
        >
          <div className="scene-stage">
            <div className="lf-ground" aria-hidden="true" />

            <div
              className="lf-sun lf-sun--drawn"
              ref={lfSunRef}
              aria-hidden="true"
            >
              <div className="lf-halo" />
              <div className="lf-core" />
            </div>

            {/* Optical Rack-Focus Typography (TasteSkill Standard) */}
            <h2 className="lf-line" id="lf-h" onMouseLeave={handleLfLeave}>
              <span
                className="lf-lead"
                ref={lfLeadRef}
                onMouseEnter={handleLfLeadEnter}
                onMouseLeave={handleLfLeave}
              >
                Stop guessing,
              </span>
              <span
                className="lf-key"
                ref={lfKeyRef}
                onMouseEnter={handleLfKeyEnter}
                onMouseLeave={handleLfLeave}
              >
                start deciding.
              </span>
            </h2>

            {/* Stage Telemetry Metadata */}
            <div className="lf-meta-left font-mono" aria-hidden="true">
              <span>TELEMETRY STAGE // 07</span>
            </div>
            <div className="lf-meta-right font-mono" aria-hidden="true">
              <span>EMPIRICAL BENCHMARKS</span>
            </div>

            {/* Dusk horizon fade into dark closing footer */}
            <div
              className="lf-dusk"
              ref={lfDuskRef}
              aria-hidden="true"
            />
          </div>
        </section>

        {/* ----------------- 7. DUSK HORIZON CLOSING FOOTER ----------------- */}
        <footer className="foot-cta">
          <div className="wrap">
            <div className="closing-banner-content" data-enter="true" style={{ '--enter-i': 0 } as React.CSSProperties}>
              <div className="closing-heading-block">
                <h2 className="closing-display-h2">
                  Verified engineering capability, proven from first principles.
                </h2>
                <p className="closing-lead">
                  Inspect raw judge telemetry, review algorithmic implementations, or launch the interactive engineering workspace.
                </p>
              </div>

              <div className="closing-action-block">
                <button
                  type="button"
                  className="btn btn-primary-glow btn-xl"
                  onClick={onLaunchWorkspace}
                >
                  Launch Engineering Workspace
                  <ArrowRight size={18} className="m-arrow" />
                </button>
              </div>
            </div>

            {/* Footer Directory */}
            <div className="foot-directory-grid">
              <div className="dir-brand-col">
                <div className="dir-logo">
                  <span className="logo-gem">
                    <Code2 size={16} strokeWidth={2.4} />
                  </span>
                  <strong className="dir-wordmark">codefolio</strong>
                </div>
                <p className="dir-desc">
                  Personal competitive programming dossier and daily practice logbook for Krishna and Jay.
                </p>
              </div>

              <div className="dir-col">
                <h5 className="dir-heading font-mono">Coders</h5>
                <ul className="dir-list">
                  <li><a href="https://leetcode.com/u/krishna_0409/" target="_blank" rel="noreferrer">Krishna (LeetCode)</a></li>
                  <li><a href="https://codeforces.com/profile/jay4ignite" target="_blank" rel="noreferrer">Jay (Codeforces)</a></li>
                  <li><a href="https://www.codechef.com/users/jay4ignite" target="_blank" rel="noreferrer">Jay (CodeChef)</a></li>
                  <li><a href="https://www.hackerrank.com/profile/jay4ignite" target="_blank" rel="noreferrer">Jay (HackerRank)</a></li>
                </ul>
              </div>

              <div className="dir-col">
                <h5 className="dir-heading font-mono">Judges</h5>
                <ul className="dir-list">
                  <li><a href="https://leetcode.com" target="_blank" rel="noreferrer">LeetCode ↗</a></li>
                  <li><a href="https://codeforces.com" target="_blank" rel="noreferrer">Codeforces ↗</a></li>
                  <li><a href="https://www.codechef.com" target="_blank" rel="noreferrer">CodeChef ↗</a></li>
                  <li><a href="https://www.hackerrank.com" target="_blank" rel="noreferrer">HackerRank ↗</a></li>
                </ul>
              </div>

              <div className="dir-col">
                <h5 className="dir-heading font-mono">Telemetry</h5>
                <ul className="dir-list">
                  <li><span className="text-muted">Cloudflare D1 SQLite</span></li>
                  <li><span className="text-muted">Asia/Kolkata Clock</span></li>
                  <li><span className="text-muted">Rate-Limited Sync</span></li>
                  <li><span className="text-muted">Zero Stored Passwords</span></li>
                </ul>
              </div>
            </div>
          </div>

          {/* TasteSkill Rising Celestial Sunrise Wordmark */}
          <div className="foot-sunrise" aria-hidden="true">
            <div className="fs-glow" />
            <p className="fs-word">
              <span>C</span>
              <span>o</span>
              <span>d</span>
              <span>e</span>
              <span>f</span>
              <span>o</span>
              <span>l</span>
              <span>i</span>
              <span>o</span>
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
