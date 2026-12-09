---
# One entry in the projects collection. This front matter feeds the
# card on /projects/, the card on Home (featured: true), and the detail
# page at /projects/watchtower/, which src/_includes/project.njk builds.
# The layout, tag and URL come from projects.11tydata.json in this folder.
title: "WatchTower"
summary: "Real-time, authenticated dashboards built with Node.js and Supabase."
order: 1
stack:
  - "Node.js"
  - "Supabase (database)"
  - "Clerk (authentication)"
featured: true
---
## Overview

WatchTower shows data on dashboards that update in real time. Users sign in with Clerk before they can see a dashboard, and Supabase stores the data.
