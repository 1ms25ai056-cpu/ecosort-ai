package com.ecosort;

import jakarta.persistence.*;

/** One collection centre. "verified" is false unless someone has confirmed the entry against an official source. */
@Entity
public class Centre {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    public String name;
    @Column(length = 300) public String address;
    public String city;
    public String pincode;
    @Column(length = 300) public String accepts;
    public boolean verified;
    @Column(length = 300) public String source;
}
