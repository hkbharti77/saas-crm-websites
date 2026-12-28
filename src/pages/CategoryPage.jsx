import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowRight, Calendar, Folder } from 'lucide-react';
import { slugify } from '../utils/slugify';
import SeoHead from '../components/SeoHead';
import NotFound from './NotFound';
import { notifyRouteMetaReady } from '../utils/routeSeoMeta';
import { API_BASE_URL } from '../config/apiConfig';
import './Blog.css';

export default function CategoryPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchStatus, setFetchStatus] = useState('loading');

  useEffect(() => {
    window.scrollTo(0, 0);
    let active = true;

    async function fetchCategoryAndPosts() {
      setLoading(true);
      setFetchStatus('loading');
      try {
        const cmsApiBase = API_BASE_URL;

        // Fetch categories and posts matching category
        const [catRes, postsRes] = await Promise.all([
          fetch(`${cmsApiBase}/api/public/categories`),
          fetch(`${cmsApiBase}/api/public/posts?category=${encodeURIComponent(slug)}&limit=50`),
        ]);
        if (!active) return;

        // Do not emit 404 when CMS backend is temporarily unreachable or failing (5xx/429)
        if (!catRes.ok && catRes.status !== 404 && !postsRes.ok && postsRes.status !== 404) {
          setFetchStatus('error');
          notifyRouteMetaReady({
            pathname: `/category/${slug}`,
            title: 'Category Temporarily Unavailable | GyanVaniAi Blog',
            status: 'error',
          });
          return;
        }

        let resolvedName = slug;
        let resolvedCategory = null;

        if (catRes.ok) {
          const catData = await catRes.json();
          if (!active) return;
          const found = (catData.categories || []).find(
            (c) => slugify(c.name) === slug || c.name.toLowerCase() === slug.toLowerCase()
          );
          if (found) {
            resolvedName = found.name;
            resolvedCategory = { name: found.name, slug, count: found.count };
          }
        }

        let categoryPosts = [];
        if (postsRes.ok) {
          const postsData = await postsRes.json();
          if (!active) return;
          categoryPosts = postsData.posts || [];
        }

        // If no posts found directly with slug, retry with resolved full name
        if (categoryPosts.length === 0 && resolvedName !== slug) {
          const retryRes = await fetch(`${cmsApiBase}/api/public/posts?category=${encodeURIComponent(resolvedName)}&limit=50`);
          if (!active) return;
          if (retryRes.ok) {
            const retryData = await retryRes.json();
            if (!active) return;
            categoryPosts = retryData.posts || [];
          }
        }

        if (categoryPosts.length === 0 && !resolvedCategory) {
          if (catRes.ok && postsRes.ok) {
            setFetchStatus('not_found');
            notifyRouteMetaReady({
              pathname: `/category/${slug}`,
              title: 'Page Not Found | Gyan VaniAi',
              status: 'not_found',
            });
          } else {
            setFetchStatus('error');
            notifyRouteMetaReady({
              pathname: `/category/${slug}`,
              title: 'Category Temporarily Unavailable | GyanVaniAi Blog',
              status: 'error',
            });
          }
          return;
        }

        const nextCategory = resolvedCategory || { name: resolvedName, slug };
        setCategory(nextCategory);
        setBlogs(categoryPosts);
        setFetchStatus('loaded');
        notifyRouteMetaReady({
          pathname: `/category/${slug}`,
          title: `${nextCategory.name} Articles | GyanVaniAi Blog`,
          status: 'ok',
        });
      } catch (error) {
        if (!active) return;
        console.error('Error fetching category page:', error);
        setFetchStatus('error');
        notifyRouteMetaReady({
          pathname: `/category/${slug}`,
          title: 'Category Temporarily Unavailable | GyanVaniAi Blog',
          status: 'error',
        });
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchCategoryAndPosts();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div
        className="blog-container page-loading-container"
        aria-busy="true"
        aria-label="Loading category articles"
      >
        <div className="route-spinner" aria-hidden="true" />
        <span className="route-loading-text">Loading category articles...</span>
      </div>
    );
  }

  if (fetchStatus === 'error') {
    return (
      <div className="blog-container" style={{ textAlign: 'center', padding: '5rem 1.5rem' }}>
        <SeoHead
          title="Category Temporarily Unavailable | GyanVaniAi Blog"
          description="We could not load this category right now. Please try again later."
          noindex={true}
        />
        <h1>Category temporarily unavailable</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '0.75rem' }}>
          Please try again shortly or browse all articles.
        </p>
        <Link to="/blog" className="blog-load-more-btn" style={{ marginTop: '1.5rem', display: 'inline-block' }}>
          ← View All Articles
        </Link>
      </div>
    );
  }

  if (fetchStatus === 'not_found') return <NotFound source="missing_category" />;

  const pageTitle = category ? `${category.name} Articles | GyanVaniAi Blog` : 'Category | GyanVaniAi Blog';
  const pageDesc = category?.description || `Browse all articles in the ${category?.name || slug} category on GyanVaniAi Blog.`;

  return (
    <div className="blog-container">
      <SeoHead
        title={pageTitle}
        description={pageDesc}
        canonical={`https://www.gyanvaniai.com/category/${slug}`}
        type="website"
      />

      {/* Hero */}
      <div className="blog-hero">
        <div className="blog-hero-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            <Folder size={16} />
            <Link to="/blog" style={{ color: 'inherit', textDecoration: 'none' }}>Blog</Link>
            <span>/</span>
            <span>{category?.name}</span>
          </div>
          <h1 className="blog-hero-title">{category?.name}</h1>
          {category?.description && (
            <p className="blog-hero-subtitle">{category.description}</p>
          )}
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {blogs.length} article{blogs.length !== 1 ? 's' : ''} in this category
          </p>
        </div>
      </div>

      {/* Posts Grid */}
      <div className="blog-main">
        {blogs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}>
            <p>No published articles in this category yet.</p>
            <Link to="/blog" style={{ color: 'var(--primary-color)', marginTop: '1rem', display: 'inline-block' }}>
              ← Back to all articles
            </Link>
          </div>
        ) : (
          <div className="blog-grid">
            {blogs.map((post) => {
              const postSlug = post.slug || post.slugId || post.id;
              return (
              <article key={post.id} className="blog-card">
                <Link to={`/blog/${postSlug}`} className="blog-card-image-link">
                  <img
                    src={post.imageUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80'}
                    alt={post.title}
                    className="blog-card-image"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80';
                    }}
                  />
                </Link>
                <div className="blog-card-content">
                  {post.category && (
                    <span className="blog-card-category">{post.category}</span>
                  )}
                  <h2 className="blog-card-title">
                    <Link to={`/blog/${postSlug}`}>{post.title}</Link>
                  </h2>
                  <p className="blog-card-excerpt">{post.excerpt}</p>
                  <div className="blog-card-meta">
                    <span className="blog-card-date">
                      <Calendar size={13} />
                      {post.date || post.publishedAt?.toDate?.().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </span>
                    {post.readTime && (
                      <span className="blog-card-read-time">{post.readTime}</span>
                    )}
                  </div>
                  <Link to={`/blog/${postSlug}`} className="blog-card-link">
                    Read Article <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            );})}
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: '3rem' }}>
          <Link to="/blog" className="blog-load-more-btn">
            ← View All Articles
          </Link>
        </div>
      </div>
    </div>
  );
}
