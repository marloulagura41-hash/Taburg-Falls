import React, { useState } from 'react';
import {
  BadgeCheck,
  ChevronRight,
  Copy,
  Heart,
  Instagram,
  MessageCircle,
  Video,
} from 'lucide-react';
import { INSTAGRAM_POSTS, INSTAGRAM_PROFILE } from '../data/siteContent';

const ProfileAvatar: React.FC<{ size?: 'sm' | 'lg' }> = ({ size = 'lg' }) => {
  const outer = size === 'lg' ? 'w-12 h-12 p-[2.5px]' : 'w-8 h-8 p-[2px]';
  const imgSize = size === 'lg' ? 'w-6 h-6' : 'w-4 h-4';

  return (
    <div
      className={`${outer} rounded-full shrink-0 flex items-center justify-center`}
      style={{
        background:
          'linear-gradient(45deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%)',
      }}
    >
      <div className="w-full h-full rounded-full bg-[#151A14] border-2 border-[#F5F1E8] flex items-center justify-center overflow-hidden">
        <img
          src={INSTAGRAM_PROFILE.avatar}
          alt={INSTAGRAM_PROFILE.name}
          className={`${imgSize} object-contain`}
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  );
};

export const InstagramFeedSection: React.FC = () => {
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});

  const toggleLike = (id: string) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      aria-label="Tàberg Falls Instagram Feed"
      className="bg-[#F5F1E8] text-[#151A14] py-12 sm:py-16 border-y border-black/10"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered IG Account Header matching Elfsight layout */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5 mb-9">
          <a
            href={INSTAGRAM_PROFILE.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3.5 group"
          >
            <ProfileAvatar size="lg" />
            <div className="text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-semibold text-[#2A3D28] group-hover:underline">
                  {INSTAGRAM_PROFILE.name}
                </span>
                <BadgeCheck
                  className="w-4 h-4 text-[#0095F6] fill-[#0095F6] stroke-white shrink-0"
                  aria-label="Verified"
                />
              </div>
              <div className="text-xs text-[#6B7068]">
                {INSTAGRAM_PROFILE.handle}
              </div>
            </div>
          </a>

          <a
            href={INSTAGRAM_PROFILE.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#6B8661] hover:bg-[#5B7452] text-white text-xs font-medium px-4 py-2 rounded-[4px] transition-colors whitespace-nowrap shrink-0"
          >
            <Instagram className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Follow</span>
          </a>
        </div>

        {/* 4-Column Responsive Instagram Post Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {INSTAGRAM_POSTS.map((post) => {
            const isLiked = !!likedIds[post.id];
            const displayLikes = post.likes + (isLiked ? 1 : 0);

            return (
              <article
                key={post.id}
                className="bg-white border border-black/10 rounded-[4px] overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
              >
                <div>
                  {/* Card User Header */}
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 px-3 py-2.5 hover:bg-black/[0.02] transition-colors"
                  >
                    <ProfileAvatar size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#151A14] leading-tight truncate">
                        {INSTAGRAM_PROFILE.username}
                      </div>
                      <div className="text-[10px] tracking-wide text-[#7A7770] uppercase leading-tight mt-0.5">
                        {post.daysAgo}
                      </div>
                    </div>
                  </a>

                  {/* Square Post Media */}
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block relative aspect-square bg-[#151A14] overflow-hidden group"
                  >
                    <img
                      src={post.image}
                      alt={post.alt}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />

                    {/* Subtle Top-Right Reel / Carousel Indicator */}
                    <span
                      className="absolute top-2.5 right-2.5 text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]"
                      aria-hidden="true"
                    >
                      {post.mediaType === 'reel' ? (
                        <Video className="w-5 h-5 fill-white/90" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </span>

                    {/* Card 4 Overlay Headline Matching IG Post Cover */}
                    {post.overlayTitle && (
                      <div className="absolute inset-x-0 top-0 p-3 pt-2.5 text-center bg-gradient-to-b from-black/70 via-black/35 to-transparent pointer-events-none">
                        <div className="font-display text-sm sm:text-base font-medium text-white leading-tight drop-shadow">
                          {post.overlayTitle}
                        </div>
                        {post.overlaySubtitle && (
                          <div className="text-[10px] font-medium text-white/95 mt-0.5 drop-shadow">
                            {post.overlaySubtitle}
                          </div>
                        )}
                        {post.overlayLocation && (
                          <div className="inline-block mt-1.5 bg-white/95 text-[#151A14] text-[9px] font-semibold px-2 py-0.5 rounded-full shadow-xs">
                            📍 {post.overlayLocation}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Subtle Carousel Arrow Cue on Multi-Photo Slide */}
                    {post.mediaType === 'carousel' && (
                      <span
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/55 text-white flex items-center justify-center"
                        aria-hidden="true"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </a>
                </div>

                {/* Likes / Comments + Caption */}
                <div className="p-3 flex-1 flex flex-col">
                  <div className="flex items-center gap-4 text-xs text-[#262626] mb-2">
                    <button
                      type="button"
                      onClick={() => toggleLike(post.id)}
                      aria-pressed={isLiked}
                      aria-label={`Like post (${displayLikes})`}
                      className="inline-flex items-center gap-1.5 hover:text-[#DD2A7B] transition-colors cursor-pointer tabular-nums"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isLiked
                            ? 'fill-[#ED4956] text-[#ED4956]'
                            : 'text-[#262626]'
                        }`}
                      />
                      <span>{displayLikes}</span>
                    </button>

                    <a
                      href={post.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 hover:text-[#151A14] transition-colors tabular-nums"
                    >
                      <MessageCircle className="w-4 h-4 text-[#262626]" />
                      <span>{post.comments}</span>
                    </a>
                  </div>

                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] leading-[1.45] text-[#262626] line-clamp-3 hover:text-black"
                  >
                    {post.caption}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
