use super::*;

fn address(text: &str) -> IpAddr {
    text.parse().unwrap()
}

#[test]
fn an_address_gets_its_place_back_when_a_connection_ends() {
    let pending = PendingConnections::new(2, 10);
    let first = pending.admit(address("10.0.0.1")).unwrap();
    let _second = pending.admit(address("10.0.0.1")).unwrap();
    assert!(pending.admit(address("10.0.0.1")).is_none());
    assert!(pending.admit(address("10.0.0.2")).is_some());

    drop(first);
    assert!(pending.admit(address("10.0.0.1")).is_some());
}

#[test]
fn all_addresses_share_the_total() {
    let pending = PendingConnections::new(2, 3);
    let held: Vec<_> = ["10.0.0.1", "10.0.0.2", "10.0.0.3"]
        .map(|text| pending.admit(address(text)).unwrap())
        .into();
    assert!(pending.admit(address("10.0.0.4")).is_none());
    drop(held);
    assert!(lock(&pending.open).is_empty());
}

#[test]
fn an_ipv6_network_shares_its_places() {
    let pending = PendingConnections::new(1, 10);
    let _held = pending.admit(address("2001:db8::1")).unwrap();
    assert!(pending.admit(address("2001:db8::2")).is_none());
}
