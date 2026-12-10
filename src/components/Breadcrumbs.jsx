import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { getBreadcrumbTrail } from '../config/seoRouteRegistry';
import './Breadcrumbs.css';

/**
 * Breadcrumbs Component
 * Renders accessible visual breadcrumbs sourced from seoRouteRegistry.
 * BreadcrumbList JSON-LD is emitted centrally by SeoHead inside the unified @graph.
 */
export default function Breadcrumbs({ customPaths = null }) {
  const location = useLocation();
  const pathname = location.pathname;

  if (pathname === '/' || pathname.startsWith('/admin')) {
    return null;
  }

  const trail = customPaths
    ? [{ label: 'Home', path: '/' }, ...customPaths]
    : getBreadcrumbTrail(pathname);

  if (trail.length <= 1) {
    return null;
  }

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol className="breadcrumbs-list">
        {trail.map((item, index) => {
          const isFirst = index === 0;
          const isLast = index === trail.length - 1;
          return (
            <li key={`${item.path}-${index}`} className={`breadcrumb-item ${isLast ? 'active' : ''}`}>
              {isLast ? (
                <span className="breadcrumb-current" aria-current="page">
                  {item.label}
                </span>
              ) : (
                <>
                  <Link to={item.path} className="breadcrumb-link">
                    {isFirst && <Home size={16} aria-hidden="true" />}
                    <span>{item.label}</span>
                  </Link>
                  <ChevronRight size={16} className="breadcrumb-separator" aria-hidden="true" />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
