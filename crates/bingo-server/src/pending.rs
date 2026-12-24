use std::collections::HashMap;
use std::net::IpAddr;
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

use crate::rate_limit::network_of;

/// Counts the connections that have not authenticated yet.
#[derive(Debug, Clone)]
pub struct PendingConnections {
    per_address: usize,
    total: usize,
    open: Arc<Mutex<HashMap<IpAddr, usize>>>,
}

/// Holds one of the places until it is dropped.
#[derive(Debug)]
pub struct PendingConnection {
    address: IpAddr,
    open: Arc<Mutex<HashMap<IpAddr, usize>>>,
}

impl PendingConnections {
    pub fn new(per_address: usize, total: usize) -> Self {
        Self {
            per_address,
            total,
            open: Arc::default(),
        }
    }

    pub fn admit(&self, address: IpAddr) -> Option<PendingConnection> {
        let address = network_of(address);
        let mut open = lock(&self.open);
        if open.values().sum::<usize>() >= self.total
            || open
                .get(&address)
                .is_some_and(|count| *count >= self.per_address)
        {
            return None;
        }
        *open.entry(address).or_default() += 1;
        Some(PendingConnection {
            address,
            open: Arc::clone(&self.open),
        })
    }
}

impl Drop for PendingConnection {
    fn drop(&mut self) {
        let mut open = lock(&self.open);
        if let Some(count) = open.get_mut(&self.address) {
            *count -= 1;
            if *count == 0 {
                open.remove(&self.address);
            }
        }
    }
}

fn lock(open: &Mutex<HashMap<IpAddr, usize>>) -> MutexGuard<'_, HashMap<IpAddr, usize>> {
    open.lock().unwrap_or_else(PoisonError::into_inner)
}

#[cfg(test)]
mod tests;
