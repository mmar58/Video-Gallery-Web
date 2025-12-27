# Svelte Frontend Plan - Video Gallery UI

## Project Overview

Modern, responsive video gallery interface built with Svelte for managing and viewing videos with advanced features like hover preview, floating windows, search, filtering, and real-time interactions.

## Technology Stack

* **Framework**: Svelte 5 (with runes)
* **Build Tool**: Vite
* **Routing**: SvelteKit or svelte-spa-router
* **State Management**: Svelte stores + context
* **HTTP Client**: Fetch API or axios
* **UI Components**: Custom components + shadcn-svelte (optional)
* **Styling**: Tailwind CSS or vanilla CSS
* **Icons**: lucide-svelte or @iconify/svelte
* **Video Player**: Video.js or custom HTML5 video
* **Drag & Drop**: svelte-dnd-action
* **Notifications**: svelte-sonner or custom toast

## Project Structure

```
video-gallery-frontend/
├── src/
│   ├── lib/
│   │   ├── components/
│   │   │   ├── video/
│   │   │   │   ├── VideoCard.svelte
│   │   │   │   ├── VideoGrid.svelte
│   │   │   │   ├── VideoPlayer.svelte
│   │   │   │   ├── FloatingPlayer.svelte
│   │   │   │   ├── VideoDetails.svelte
│   │   │   │   ├── VideoThumbnail.svelte
│   │   │   │   └── HoverPreview.svelte
│   │   │   ├── ui/
│   │   │   │   ├── Button.svelte
│   │   │   │   ├── Input.svelte
│   │   │   │   ├── Modal.svelte
│   │   │   │   ├── Dropdown.svelte
│   │   │   │   ├── Tag.svelte
│   │   │   │   ├── Rating.svelte
│   │   │   │   ├── Pagination.svelte
│   │   │   │   └── Toast.svelte
│   │   │   ├── search/
│   │   │   │   ├── SearchBar.svelte
│   │   │   │   ├── FilterPanel.svelte
│   │   │   │   └── SortOptions.svelte
│   │   │   ├── modals/
│   │   │   │   ├── RenameModal.svelte
│   │   │   │   ├── DeleteConfirmModal.svelte
│   │   │   │   ├── CategoryModal.svelte
│   │   │   │   ├── TagModal.svelte
│   │   │   │   └── VideoInfoModal.svelte
│   │   │   └── layout/
│   │   │       ├── Header.svelte
│   │   │       ├── Sidebar.svelte
│   │   │       └── Footer.svelte
│   │   ├── stores/
│   │   │   ├── videoStore.js
│   │   │   ├── filterStore.js
│   │   │   ├── playerStore.js
│   │   │   ├── uiStore.js
│   │   │   └── categoryStore.js
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── videoService.js
│   │   │   ├── categoryService.js
│   │   │   └── uploadService.js
│   │   ├── utils/
│   │   │   ├── formatters.js
│   │   │   ├── validators.js
│   │   │   ├── debounce.js
│   │   │   └── videoUtils.js
│   │   └── types/
│   │       └── index.js
│   ├── routes/
│   │   ├── +page.svelte          # Home/Gallery
│   │   ├── +layout.svelte        # Root layout
│   │   ├── video/
│   │   │   └── [id]/
│   │   │       └── +page.svelte  # Video detail page
│   │   ├── categories/
│   │   │   └── +page.svelte      # Category management
│   │   └── settings/
│   │       └── +page.svelte      # Settings page
│   ├── app.css                   # Global styles
│   └── app.html                  # HTML template
├── static/
│   ├── favicon.ico
│   └── icons/
├── .env.example
├── .env
├── svelte.config.js
├── vite.config.js
├── tailwind.config.js
├── package.json
└── README.md
```

## Key Features & Implementation

### 1. Video Card Component with Hover Preview

**VideoCard.svelte**

```svelte
<script>
  import { onMount, onDestroy } from 'svelte';
  import { createEventDispatcher } from 'svelte';
  
  export let video;
  
  let videoElement;
  let isHovering = false;
  let hoverTimeout;
  let pauseTimeout;
  
  const dispatch = createEventDispatcher();
  
  function handleMouseEnter() {
    isHovering = true;
    
    // Start playing after brief delay
    hoverTimeout = setTimeout(() => {
      if (videoElement && isHovering) {
        videoElement.currentTime = 0;
        videoElement.play().catch(err => console.log('Play error:', err));
      }
    }, 300);
  }
  
  function handleMouseLeave() {
    isHovering = false;
    clearTimeout(hoverTimeout);
    
    // Pause after brief delay
    pauseTimeout = setTimeout(() => {
      if (videoElement && !isHovering) {
        videoElement.pause();
        videoElement.currentTime = 0;
      }
    }, 500);
  }
  
  function handlePlay(fullscreen = false) {
    dispatch('play', { video, fullscreen });
  }
  
  function handleLike() {
    dispatch('like', { videoId: video.id });
  }
  
  function handleRate(rating) {
    dispatch('rate', { videoId: video.id, rating });
  }
  
  onDestroy(() => {
    clearTimeout(hoverTimeout);
    clearTimeout(pauseTimeout);
  });
</script>

<div class="video-card"
     on:mouseenter={handleMouseEnter}
     on:mouseleave={handleMouseLeave}>
  
  <div class="thumbnail-container">
    <video
      bind:this={videoElement}
      src="/api/stream/{video.id}"
      muted
      loop
      class="thumbnail-video"
      preload="metadata"
      poster={video.thumbnail_path}>
    </video>
    
    <div class="overlay">
      <button class="play-btn" on:click={() => handlePlay(false)}>
        <PlayIcon />
      </button>
      <button class="fullscreen-btn" on:click={() => handlePlay(true)}>
        <MaximizeIcon />
      </button>
    </div>
    
    <div class="duration">{formatDuration(video.duration)}</div>
  </div>
  
  <div class="card-content">
    <h3 class="title">{video.title}</h3>
    <p class="description">{video.description || 'No description'}</p>
    
    <div class="tags">
      {#each video.tags as tag}
        <span class="tag">{tag.name}</span>
      {/each}
    </div>
    
    <div class="stats">
      <span class="stat">
        <EyeIcon size={16} />
        {video.views}
      </span>
      <span class="stat">
        <HeartIcon size={16} class={video.isLiked ? 'liked' : ''} />
        {video.likes}
      </span>
      <span class="stat">
        <StarIcon size={16} />
        {video.rating.toFixed(1)}
      </span>
    </div>
    
    <div class="actions">
      <button on:click={handleLike} class="action-btn">
        <HeartIcon size={18} />
        Like
      </button>
      <button on:click={() => dispatch('rename', video)} class="action-btn">
        <EditIcon size={18} />
        Rename
      </button>
      <button on:click={() => dispatch('delete', video)} class="action-btn danger">
        <TrashIcon size={18} />
        Delete
      </button>
      <button on:click={() => dispatch('info', video)} class="action-btn">
        <InfoIcon size={18} />
        Info
      </button>
    </div>
  </div>
</div>

<style>
  .video-card {
    background: var(--card-bg);
    border-radius: 12px;
    overflow: hidden;
    transition: transform 0.2s, box-shadow 0.2s;
    cursor: pointer;
  }
  
  .video-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  }
  
  .thumbnail-container {
    position: relative;
    width: 100%;
    padding-top: 56.25%; /* 16:9 aspect ratio */
    overflow: hidden;
    background: #000;
  }
  
  .thumbnail-video {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  
  .overlay {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    opacity: 0;
    transition: opacity 0.2s;
  }
  
  .video-card:hover .overlay {
    opacity: 1;
  }
  
  .duration {
    position: absolute;
    bottom: 8px;
    right: 8px;
    background: rgba(0, 0, 0, 0.8);
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 0.75rem;
    color: white;
  }
  
  .card-content {
    padding: 1rem;
  }
  
  .title {
    font-size: 1.1rem;
    font-weight: 600;
    margin-bottom: 0.5rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  .actions {
    display: flex;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }
  
  .action-btn {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    padding: 0.5rem;
    border: none;
    border-radius: 6px;
    background: var(--btn-bg);
    color: var(--btn-text);
    font-size: 0.875rem;
    cursor: pointer;
    transition: background 0.2s;
  }
  
  .action-btn:hover {
    background: var(--btn-hover);
  }
  
  .action-btn.danger:hover {
    background: #dc2626;
    color: white;
  }
</style>
```

### 2. Floating Video Player

**FloatingPlayer.svelte**

```svelte
<script>
  import { onMount } from 'svelte';
  import Draggable from './Draggable.svelte';
  
  export let video;
  export let onClose;
  
  let player;
  let position = { x: window.innerWidth - 420, y: window.innerHeight - 300 };
  let size = { width: 400, height: 225 };
  let isResizing = false;
  
  function toggleFullscreen() {
    if (player.requestFullscreen) {
      player.requestFullscreen();
    }
  }
  
  function handleResize(corner, delta) {
    size.width = Math.max(300, size.width + delta.x);
    size.height = Math.max(169, size.height + delta.y);
  }
</script>

<Draggable bind:position>
  <div class="floating-player" 
       style="left: {position.x}px; top: {position.y}px; width: {size.width}px;">
    
    <div class="player-header">
      <span class="player-title">{video.title}</span>
      <div class="player-controls">
        <button on:click={toggleFullscreen} title="Fullscreen">
          <MaximizeIcon size={16} />
        </button>
        <button on:click={onClose} title="Close">
          <XIcon size={16} />
        </button>
      </div>
    </div>
    
    <video
      bind:this={player}
      src="/api/stream/{video.id}"
      controls
      autoplay
      style="width: 100%; height: {size.height}px;">
    </video>
    
    <!-- Resize handles -->
    <div class="resize-handle bottom-right"
         on:mousedown={(e) => handleResizeStart(e, 'bottom-right')}>
    </div>
  </div>
</Draggable>

<style>
  .floating-player {
    position: fixed;
    z-index: 9999;
    background: #1a1a1a;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.6);
  }
  
  .player-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem;
    background: #2a2a2a;
    cursor: move;
  }
  
  .resize-handle {
    position: absolute;
    width: 10px;
    height: 10px;
    background: #4a4a4a;
    cursor: nwse-resize;
  }
  
  .resize-handle.bottom-right {
    bottom: 0;
    right: 0;
  }
</style>
```

### 3. Search & Filter Store

**filterStore.js**

```javascript
import { writable, derived } from 'svelte/store';
import { videoStore } from './videoStore';

export const searchQuery = writable('');
export const selectedCategories = writable([]);
export const selectedTags = writable([]);
export const minRating = writable(0);
export const minLikes = writable(0);
export const sortBy = writable('created_at');
export const sortOrder = writable('desc');

export const filteredVideos = derived(
  [videoStore, searchQuery, selectedCategories, selectedTags, minRating, minLikes, sortBy, sortOrder],
  ([$videos, $query, $cats, $tags, $minRating, $minLikes, $sortBy, $order]) => {
    let filtered = $videos;
    
    // Text search
    if ($query) {
      const q = $query.toLowerCase();
      filtered = filtered.filter(v => 
        v.title.toLowerCase().includes(q) ||
        v.description?.toLowerCase().includes(q) ||
        v.filename.toLowerCase().includes(q)
      );
    }
    
    // Category filter
    if ($cats.length > 0) {
      filtered = filtered.filter(v => 
        v.categories.some(c => $cats.includes(c.id))
      );
    }
    
    // Tag filter
    if ($tags.length > 0) {
      filtered = filtered.filter(v => 
        v.tags.some(t => $tags.includes(t.id))
      );
    }
    
    // Rating filter
    if ($minRating > 0) {
      filtered = filtered.filter(v => v.rating >= $minRating);
    }
    
    // Likes filter
    if ($minLikes > 0) {
      filtered = filtered.filter(v => v.likes >= $minLikes);
    }
    
    // Sort
    filtered.sort((a, b) => {
      const aVal = a[$sortBy];
      const bVal = b[$sortBy];
      const comparison = aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
      return $order === 'desc' ? -comparison : comparison;
    });
    
    return filtered;
  }
);

export function resetFilters() {
  searchQuery.set('');
  selectedCategories.set([]);
  selectedTags.set([]);
  minRating.set(0);
  minLikes.set(0);
  sortBy.set('created_at');
  sortOrder.set('desc');
}
```

### 4. Video Service with API Integration

**videoService.js**

```javascript
import { api } from './api';

export const videoService = {
  async getAll(params = {}) {
    const response = await api.get('/videos', { params });
    return response.data;
  },
  
  async getById(id) {
    const response = await api.get(`/videos/${id}`);
    return response.data;
  },
  
  async search(params) {
    const response = await api.get('/search', { params });
    return response.data;
  },
  
  async update(id, data) {
    const response = await api.put(`/videos/${id}`, data);
    return response.data;
  },
  
  async rename(id, newName) {
    const response = await api.patch(`/videos/${id}/rename`, { filename: newName });
    return response.data;
  },
  
  async delete(id) {
    await api.delete(`/videos/${id}`);
  },
  
  async like(id) {
    const response = await api.post(`/videos/${id}/like`);
    return response.data;
  },
  
  async rate(id, rating) {
    const response = await api.post(`/videos/${id}/rate`, { rating });
    return response.data;
  },
  
  async incrementView(id) {
    await api.patch(`/videos/${id}/view`);
  },
  
  async addCategories(id, categoryIds) {
    const response = await api.post(`/videos/${id}/categories`, { categoryIds });
    return response.data;
  },
  
  async removeCategory(id, categoryId) {
    await api.delete(`/videos/${id}/categories/${categoryId}`);
  },
  
  async addTags(id, tagNames) {
    const response = await api.post(`/videos/${id}/tags`, { tags: tagNames });
    return response.data;
  },
  
  async removeTag(id, tagId) {
    await api.delete(`/videos/${id}/tags/${tagId}`);
  },
  
  getStreamUrl(id) {
    return `${import.meta.env.VITE_API_URL}/stream/${id}`;
  },
  
  getThumbnailUrl(id) {
    return `${import.meta.env.VITE_API_URL}/thumbnails/${id}`;
  }
};
```

### 5. Main Gallery Page

**+page.svelte**

```svelte
<script>
  import { onMount } from 'svelte';
  import { videoStore, loadVideos } from '$lib/stores/videoStore';
  import { filteredVideos, searchQuery, sortBy } from '$lib/stores/filterStore';
  import { activeFloatingPlayers, openFloatingPlayer } from '$lib/stores/playerStore';
  
  import VideoGrid from '$lib/components/video/VideoGrid.svelte';
  import SearchBar from '$lib/components/search/SearchBar.svelte';
  import FilterPanel from '$lib/components/search/FilterPanel.svelte';
  import FloatingPlayer from '$lib/components/video/FloatingPlayer.svelte';
  import Pagination from '$lib/components/ui/Pagination.svelte';
  import RenameModal from '$lib/components/modals/RenameModal.svelte';
  import DeleteConfirmModal from '$lib/components/modals/DeleteConfirmModal.svelte';
  
  import { videoService } from '$lib/services/videoService';
  import { showToast } from '$lib/stores/uiStore';
  
  let currentPage = 1;
  let itemsPerPage = 20;
  let totalVideos = 0;
  let showFilterPanel = false;
  let videoToRename = null;
  let videoToDelete = null;
  
  $: paginatedVideos = $filteredVideos.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  
  $: totalPages = Math.ceil($filteredVideos.length / itemsPerPage);
  
  onMount(async () => {
    await loadVideos();
  });
  
  async function handlePlay({ detail }) {
    const { video, fullscreen } = detail;
    
    if (fullscreen) {
      // Open in new window/tab
      window.open(`/video/${video.id}`, '_blank');
    } else {
      // Open floating player
      openFloatingPlayer(video);
    }
    
    // Increment view count
    await videoService.incrementView(video.id);
  }
  
  async function handleLike({ detail }) {
    try {
      await videoService.like(detail.videoId);
      await loadVideos();
      showToast('success', 'Video liked!');
    } catch (err) {
      showToast('error', 'Failed to like video');
    }
  }
  
  async function handleRate({ detail }) {
    try {
      await videoService.rate(detail.videoId, detail.rating);
      await loadVideos();
      showToast('success', 'Rating submitted!');
    } catch (err) {
      showToast('error', 'Failed to rate video');
    }
  }
  
  async function handleRename(newName) {
    try {
      await videoService.rename(videoToRename.id, newName);
      await loadVideos();
      showToast('success', 'Video renamed!');
      videoToRename = null;
    } catch (err) {
      showToast('error', 'Failed to rename video');
    }
  }
  
  async function handleDelete() {
    try {
      await videoService.delete(videoToDelete.id);
      await loadVideos();
      showToast('success', 'Video deleted!');
      videoToDelete = null;
    } catch (err) {
      showToast('error', 'Failed to delete video');
    }
  }
</script>

<div class="page-container">
  <header class="page-header">
    <h1>Video Gallery</h1>
    
    <div class="header-actions">
      <SearchBar bind:value={$searchQuery} />
      <button class="filter-toggle" on:click={() => showFilterPanel = !showFilterPanel}>
        <FilterIcon />
        Filters
      </button>
    </div>
  </header>
  
  {#if showFilterPanel}
    <FilterPanel />
  {/if}
  
  <div class="gallery-stats">
    <span>{$filteredVideos.length} videos</span>
    <span>•</span>
    <span>Page {currentPage} of {totalPages}</span>
  </div>
  
  <VideoGrid
    videos={paginatedVideos}
    on:play={handlePlay}
    on:like={handleLike}
    on:rate={handleRate}
    on:rename={(e) => videoToRename = e.detail}
    on:delete={(e) => videoToDelete = e.detail}
  />
  
  {#if totalPages > 1}
    <Pagination
      currentPage={currentPage}
      totalPages={totalPages}
      on:change={(e) => currentPage = e.detail}
    />
  {/if}
  
  <!-- Floating players -->
  {#each $activeFloatingPlayers as player (player.id)}
    <FloatingPlayer
      video={player.video}
      onClose={() => closeFloatingPlayer(player.id)}
    />
  {/each}
  
  <!-- Modals -->
  {#if videoToRename}
    <RenameModal
      video={videoToRename}
      on:confirm={(e) => handleRename(e.detail)}
      on:cancel={() => videoToRename = null}
    />
  {/if}
  
  {#if videoToDelete}
    <DeleteConfirmModal
      video={videoToDelete}
      on:confirm={handleDelete}
      on:cancel={() => videoToDelete = null}
    />
  {/if}
</div>

<style>
  .page-container {
    min-height: 100vh;
    background: var(--bg-primary);
    color: var(--text-primary);
  }
  
  .page-header {
    padding: 2rem;
    background: var(--bg-secondary);
    border-bottom: 1px solid var(--border-color);
  }
  
  .header-actions {
    display: flex;
    gap: 1rem;
    margin-top: 1rem;
  }
  
  .gallery-stats {
    padding: 1rem 2rem;
    display: flex;
    gap: 0.5rem;
    color: var(--text-secondary);
    font-size: 0.875rem;
  }
</style>
```

### 6. Player Store for Multiple Videos

**playerStore.js**

```javascript
import { writable } from 'svelte/store';

function createPlayerStore() {
  const { subscribe, update } = writable([]);
  
  return {
    subscribe,
    
    openFloatingPlayer(video) {
      update(players => {
        // Check if already open
        if (players.find(p => p.video.id === video.id)) {
          return players;
        }
        
        // Add new player
        return [...players, {
          id: crypto.randomUUID(),
          video,
          position: {
            x: window.innerWidth - 420 - (players.length * 50),
            y: 100 + (players.length * 50)
          }
        }];
      });
    },
    
    closeFloatingPlayer(playerId) {
      update(players => players.filter(p => p.id !== playerId));
    },
    
    closeAll() {
      update(() => []);
    }
  };
}

export const activeFloatingPlayers = createPlayerStore();
export const { openFloatingPlayer, closeFloatingPlayer } = activeFloatingPlayers;
```

## Styling Approach

### Option 1: Tailwind CSS

```bash
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### Option 2: Custom CSS with Variables

```css
/* app.css */
:root {
  --bg-primary: #0f0f0f;
  --bg-secondary: #1a1a1a;
  --bg-tertiary: #2a2a2a;
  
  --text-primary: #ffffff;
  --text-secondary: #b3b3b3;
  --text-tertiary: #808080;
  
  --accent-primary: #e50914;
  --accent-secondary: #ff4444;
  
  --border-color: #333333;
  
  --card-bg: #1f1f1f;
  --btn-bg: #2a2a2a;
  --btn-hover: #3a3a3a;
}

[data-theme="light"] {
  --bg-primary: #ffffff;
  --bg-secondary: #f5f5f5;
  --text-primary: #000000;
  /* ... */
}
```

## Environment Configuration

**.env.example**

```env
VITE_API_URL=http://localhost:3000/api
VITE_WS_URL=ws://localhost:3000
VITE_ITEMS_PER_PAGE=20
VITE_ENABLE_ANALYTICS=false
```

## Installation Steps

### 1. Create SvelteKit Project

```bash
npm create svelte@latest video-gallery-frontend
cd video-gallery-frontend
npm install
```

### 2. Install Dependencies

```bash
# UI & Styling
npm install -D tailwindcss postcss autoprefixer
npm install lucide-svelte

# HTTP Client
npm install axios

# Utilities
npm install date-fns

# Optional: Component Library
npm install shadcn-svelte

# Optional: Drag & Drop
npm install svelte-dnd-action
```

### 3. Configure Vite

```javascript
// vite.config.js
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
});
```

## Responsive Design

### Breakpoints

```css
/* Mobile: < 640px */
/* Tablet: 640px - 1024px */
/* Desktop: > 1024px */

@media (max-width: 640px) {
  .gallery {
    grid-template-columns: 1fr;
  }
}

@media (min-width: 641px) and (max-width: 1024px) {
  .gallery {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1025px) {
  .gallery {
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  }
}
```

## Performance Optimizations


1. **Lazy Loading**
   * Use Intersection Observer for videos
   * Load thumbnails on demand
   * Virtual scrolling for large lists
2. **Video Optimization**
   * Preload metadata only
   * Lazy load video streams
   * Cache video elements
3. **Bundle Optimization**
   * Code splitting by route
   * Dynamic imports for modals
   * Tree shaking unused components

## Accessibility

* Keyboard navigation support
* ARIA labels on all interactive elements
* Focus management for modals
* Screen reader friendly
* Contrast ratios meet WCAG standards

## Testing Strategy

```bash
# Install testing libraries
npm install -D @testing-library/svelte vitest jsdom
```

## Build & Deploy

```bash
# Development
npm run dev

# Build
npm run build

# Preview production build
npm run preview
```

## Progressive Enhancement Features


1. **Offline Support** (Service Worker)
2. **PWA Capabilities**
3. **Keyboard Shortcuts**
4. **Dark/Light Theme Toggle**
5. **Customizable Grid Sizes**
6. **Video Queue/Playlist**
7. **Watch History**
8. **Favorites/Bookmarks**

## Browser Support

* Chrome/Edge: Latest 2 versions
* Firefox: Latest 2 versions
* Safari: Latest 2 versions
* Mobile browsers: iOS 13+, Android 8+

## Next Steps


 1. Set up SvelteKit project
 2. Create component library
 3. Implement state management
 4. Build video grid and cards
 5. Add hover preview functionality
 6. Implement floating player
 7. Create search and filters
 8. Add CRUD modals
 9. Integrate with backend API
10. Style and polish UI
11. Add responsive design
12. Optimize performance
13. Write tests
14. Deploy application


